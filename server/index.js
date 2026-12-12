import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "..", "dist");
const port = Number(process.env.PORT || 3100);

const app = express();

// Caches that survive restarts, so searches already made (or warmed up) come back instantly
const cacheDir = path.resolve(__dirname, ".cache");
const savers = [];
function persisted(name) {
  const file = path.join(cacheDir, `${name}.json`);
  let map = new Map();
  try {
    map = new Map(JSON.parse(fs.readFileSync(file, "utf8")));
  } catch {
    /* start empty */
  }
  let timer = null;
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(file, JSON.stringify([...map]));
      } catch {
        /* the cache just stays in memory */
      }
    }, 500);
  };
  const set = map.set.bind(map);
  map.set = (k, v) => {
    set(k, v);
    save();
    return map;
  };
  savers.push(save);
  return map;
}
app.use(express.json());

// Cache Oriane search responses (on disk too) so refreshing or restarting does not burn credits
const clipCache = persisted("clips");
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

// Without these, "Stelvio" returns the Alfa Romeo car and news clips
const SPORT_HASHTAGS = {
  cycling: [
    "cycling", "roadbike", "roadcycling", "bikelife", "cyclinglife", "cyclist",
    "bike", "ciclismo", "radfahren", "velo", "bicicletta", "gravel",
  ],
  running: [
    "trailrunning", "trailrun", "trailrunner", "running", "run", "runner",
    "ultrarunning", "ultramarathon", "skyrunning", "mountainrunning",
  ],
  hiking: [
    "hiking", "hike", "hiker", "trekking", "trek", "mountains", "outdoors",
    "wandern", "senderismo", "randonnee", "backpacking",
  ],
};

const YOUTUBE_SPORT_WORDS = { cycling: "cycling", running: "trail run", hiking: "hike" };
const youtubeCache = new Map();

function formatIsoDuration(iso) {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "");
  if (!m) return "";
  const [h, min, sec] = [m[1], m[2], m[3]].map((v) => Number(v || 0));
  const pad = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(min)}:${pad(sec)}` : `${min}:${pad(sec)}`;
}

function buildSourceUrl(item) {
  const platform = String(item.platform || "").toLowerCase();
  const id = item.platformId || "";
  const handle = item.profileHandle || "";
  if (platform === "tiktok" && handle && id) {
    return `https://www.tiktok.com/@${handle}/video/${id}`;
  }
  if (platform === "instagram" && id) {
    return `https://www.instagram.com/p/${id}/`;
  }
  if (platform === "youtube" && id) {
    return `https://www.youtube.com/watch?v=${id}`;
  }
  return "";
}

function normalizeClip(item) {
  return {
    id: item.id,
    platform: item.platform || "unknown",
    platformId: item.platformId || "",
    creatorHandle: item.profileHandle || "",
    creatorName: item.profileDisplayName || item.profileHandle || "Unknown creator",
    viewsCount: typeof item.viewsCount === "number" ? item.viewsCount : null,
    likesCount: typeof item.likesCount === "number" ? item.likesCount : null,
    publishedAt: item.publishedAt || null,
    caption: item.caption || item.title || "",
    thumbnailUrl: item.thumbnailMediaUrl || "",
    sourceUrl: buildSourceUrl(item),
    hashtags: Array.isArray(item.hashtags) ? item.hashtags : [],
    // Only filled by the "full" projection: what is said and shown in the video, and its location tag
    spoken: (item.media || []).map((m) => m.transcript || "").join(" ").trim(),
    onScreen: (item.media || [])
      .flatMap((m) => (Array.isArray(m.onScreenText) ? m.onScreenText : m.onScreenText ? [m.onScreenText] : []))
      .join(" · ")
      .trim(),
    locationName: item.locationName || "",
  };
}

// ---- Is a post really about the typed place? ----
const MODIFIER_BEFORE = new Set(["north", "south", "east", "west", "little", "upper", "lower", "new", "old", "great", "mini"]);
const OK_AFTER = new Set(["national", "nature", "aerial", "cableway", "cable", "summit", "peak", "trail", "hike", "range", "massif", "via", "in", "is"]);
const PASSIVE_BEFORE =
  /(views?|vistas?|panorama)( \w+){0,2} (of|over|across|to|towards?)\s*$|(foot|base|edge|flanks?) of\s*$|along( the)?( \w+)? slopes of\s*$|(overlooking|facing|between|towards?|behind|below|beneath|backdrop of|shadow of|next to|near|from)\s*$/i;
const CLIMB_WORDS =
  /\b(climb\w*|hik\w*|summit\w*|up|ascen\w*|route|trail\w*|top|peak|took on|takes on|taking on|conquer\w*|gorge|scrambl\w*|trek\w*|walk\w*|ran|run\w*|rode|rid\w*)\b/i;
const SPORT_WORDS = {
  cycling: /\b(rid\w*|rode|cycl\w*|bike\w*|climb\w*|km|gravel)\b/i,
  running: /\b(run\w*|ran|trail\w*|km|race)\b/i,
  hiking: /\b(hik\w*|trail\w*|summit\w*|trek\w*|climb\w*|peak|scrambl\w*|walk\w*)\b/i,
};

// Doing the sport, said in words: lets in posts with no sport hashtag
const DOING_WORDS = {
  cycling: /\b(rid(e|es|ing)|rode|cycl\w*|bike|biking|cyclists?|peloton|kom|strava|watts|saddle|cadence|ascent)\b/i,
  running: /\b(trail ?run\w*|run(s|ning)?|ran|runners?|strava|pace|ultra)\b/i,
  hiking: /\b(hik\w*|trek\w*|scrambl\w*|summit(ed|ing)?|trail ?head|walked up|climb\w*)\b/i,
};
// ...but not by car, bus or cable car
// Adverts and business stories that happen to pass by the place
const PROMO = /\b(invest\w*|brand|business|discount|giveaway|promo|use code|comment [A-Z]{3,}|link in (my )?bio)\b/i;
const NOT_SELF_POWERED = /\b(driv\w*|drove|car|cars|bus|motorbike|motorcycle|cable ?car|cableway|chairlift)\b/i;

// Extra race words that count when heard or shown in a video (the caption must still be about the sport)
const HEARD_WORDS = {
  cycling: /\b(tour de france|tdf|giro|vuelta|stage|breakaway|attack\w*|yellow jersey|gc|kom|climb\w*)\b/i,
  running: /\b(race|finish|km|climb\w*|summit)\b/i,
  hiking: /\b(walk\w*|path|summit|top|climb\w*|way up)\b/i,
};
// "definitely not Snowdon", "the equivalent of Mont Ventoux": compared with, not done
const COMPARED_BEFORE = /\b(not|than|like|equivalent|équivalent|compared (to|with)|versus|vs)\b[^.!?]{0,14}$/i;

const NEARBY_WORDS = {
  cycling: /\b(rid(e|ing)|rode|cycl\w*|bike ride|km)\b/i,
  running: /\b(trail ?run\w*|run(ning)?|ran)\b/i,
  hiking: /\b(hik\w*|trail\w*|summit\w*|trek\w*|scrambl\w*)\b/i,
};

function nearlyEqual(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || b.length < 8) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const tail = (x, n) => x.slice(i + n);
  return tail(a, 1) === tail(b, 1) || tail(a, 1) === tail(b, 0) || tail(a, 0) === tail(b, 1);
}

function isListicle(caption) {
  const pins = (caption.match(/📍/gu) || []).length;
  const bullets = (caption.match(/(^|\n)\s*(•|-|–|\d+[.)])\s/g) || []).length + (caption.match(/•/g) || []).length;
  // "🪻 Gigondas: … 🪻 Mont Ventoux: …" or "see: … hike: … eat: …"
  const leads = (caption.match(/(^|\n)\s*(\p{Extended_Pictographic})/gu) || []).map((m) => m.trim());
  const sameEmoji = Math.max(0, ...Object.values(leads.reduce((n, e) => ({ ...n, [e]: (n[e] || 0) + 1 }), {})));
  const labels = (caption.match(/(^|\n)\s*\p{L}+:\s/gu) || []).length;
  const inlineLabels = (caption.match(/(^|\s)[a-z]+:\s/g) || []).length;
  return pins >= 3 || bullets >= 3 || sameEmoji >= 3 || labels >= 4 || inlineLabels >= 5;
}

// News and driving posts are about the place, but not about going up it
const OFF_TOPIC = /\b(wild ?fires?|on fire|blaze|bushfire|scenic (route|drive)|road trip|drive along)\b/i;

// Captions use straight and curly apostrophes ("Sir Lowry's" / "Sir Lowry’s"): search both
const apos = (vals) => [...new Set(vals.flatMap((v) => [v, v.replace(/'/g, "’"), v.replace(/’/g, "'")]))];

function aboutPlace(clip, phrase, sport) {
  const caption = (clip.caption || "").replace(/’/g, "'");
  phrase = phrase.replace(/’/g, "'");
  if (isListicle(caption)) return false;
  const tag = phrase.toLowerCase().replace(/[^a-z0-9]/g, "");
  const tagged = (clip.hashtags || []).some((h) => nearlyEqual(String(h).toLowerCase().replace(/[^a-z0-9]/g, ""), tag));
  const words = phrase.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(^|[^\\p{L}])(${words.join("\\s+")})(?![\\p{L}])`, "giu");
  let mentions = 0;
  let strong = false;
  let early = false;
  for (const m of caption.matchAll(re)) {
    mentions++;
    const start = m.index + m[1].length;
    const end = start + m[2].length;
    const before = caption.slice(Math.max(0, start - 40), start);
    const after = caption.slice(end, end + 40);
    const prevWord = (before.match(/(\p{L}+)\s+$/u) || [])[1] || "";
    const nextWord = (after.match(/^\s+(\p{L}+)/u) || [])[1] || "";
    if (MODIFIER_BEFORE.has(prevWord.toLowerCase())) continue;
    if (/^\p{Lu}/u.test(prevWord) && !/[.!?:\n]\s*\p{L}+\s+$/u.test(before) && before.trim() !== prevWord) continue;
    if (/^\p{Lu}/u.test(nextWord) && !OK_AFTER.has(nextWord.toLowerCase())) continue;
    if (PASSIVE_BEFORE.test(before)) continue;
    const climbNear = CLIMB_WORDS.test(before.slice(-30)) || CLIMB_WORDS.test(after.slice(0, 30));
    if (climbNear || (start < 100 && (tagged || caption.length < 160 || SPORT_WORDS[sport]?.test(caption)))) strong = true;
    if (start < 100) early = true;
  }
  // A post that opens about another landmark ("HIKING LION'S HEAD ...") only mentions the place in passing
  const lead = caption.slice(0, 100);
  const otherLandmark = /(\p{Lu}[\p{L}’']+\s){1,2}(Head|Peak|Pike|Fell|Kop|Mountain|Pass|Trail|Gorge|Falls|Hill|HEAD|PEAK|PIKE|PASS|TRAIL)\b/u.exec(lead);
  if (strong && !early && !tagged && otherLandmark && !re.test(otherLandmark[0])) return false;
  if (strong) return true;
  return tagged && mentions === 0;
}

// A post found by its spoken words, on-screen text or location tag: is it about doing the sport at the place?
// Returns the words that matched (quoted as found) or null.
function heardAbout(clip, kind, text, phrase, sport) {
  const caption = (clip.caption || "").replace(/’/g, "'");
  text = (text || "").replace(/’/g, "'");
  if (!text || isListicle(caption) || OFF_TOPIC.test(caption) || PROMO.test(caption) || NOT_SELF_POWERED.test(caption))
    return null;
  // The caption or hashtags must be about the sport too
  const sportTagged = (clip.hashtags || []).some((h) => SPORT_HASHTAGS[sport].includes(String(h).toLowerCase()));
  if (!sportTagged && !DOING_WORDS[sport].test(caption) && !SPORT_WORDS[sport].test(caption)) return null;
  const nameRe = new RegExp(phrase.replace(/[’']/g, "'").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  if (kind === "location") {
    // "Table Mountain Aerial Cableway" is the cable car, not the climb
    if (NOT_SELF_POWERED.test(text)) return null;
    for (const m of text.matchAll(nameRe)) {
      const prevWord = (text.slice(0, m.index).match(/(\p{L}+)\s*$/u) || [])[1] || "";
      if (!MODIFIER_BEFORE.has(prevWord.toLowerCase())) return text;
    }
    return null;
  }
  const doing = (t) => DOING_WORDS[sport].test(t) || HEARD_WORDS[sport].test(t);
  for (const m of text.matchAll(nameRe)) {
    const before = text.slice(Math.max(0, m.index - 40), m.index);
    const prevWord = (before.match(/(\p{L}+)\s+$/u) || [])[1] || "";
    if (MODIFIER_BEFORE.has(prevWord.toLowerCase()) || PASSIVE_BEFORE.test(before) || COMPARED_BEFORE.test(before)) continue;
    let near;
    if (kind === "onscreen") {
      // On-screen text is often map labels or ranked lists: the sport word must be in the same line of text
      const from = Math.max(text.lastIndexOf(" · ", m.index), text.lastIndexOf("\n", m.index), 0);
      const ends = [text.indexOf(" · ", m.index), text.indexOf("\n", m.index)].filter((i) => i >= 0);
      near = text.slice(from, ends.length ? Math.min(...ends) : text.length);
      if (/^\W*\d+[.)]/.test(near.trim())) continue;
    } else near = text.slice(Math.max(0, m.index - 120), m.index + m[0].length + 120);
    if (OFF_TOPIC.test(near) || NOT_SELF_POWERED.test(near) || PROMO.test(near) || !doing(near)) continue;
    if (kind === "onscreen") return near.replace(/^[\s·]+|[\s·]+$/g, "");
    const from = Math.max(0, m.index - 60);
    const to = Math.min(text.length, m.index + m[0].length + 60);
    const quote = text.slice(from, to).replace(/^\S*\s/, from ? "" : "$&").replace(/\s\S*$/, to < text.length ? "" : "$&").trim();
    return `${from ? "…" : ""}${quote}${to < text.length ? "…" : ""}`;
  }
  return null;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    app: "a-hill-like-mine",
    orianeConnected: Boolean(process.env.ORIANE_API_KEY),
    youtubeConnected: Boolean(process.env.YOUTUBE_API_KEY),
  });
});

app.get("/api/youtube/search", async (req, res) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "YouTube key is not connected yet.", code: "YOUTUBE_KEY_MISSING" });
  }
  const q = String(req.query.q || "").trim();
  const sport = String(req.query.sport || "").trim().toLowerCase();
  if (!q) return res.status(400).json({ error: "Provide q query parameter." });

  const searchText = `${q} ${YOUTUBE_SPORT_WORDS[sport] || ""}`.trim();
  const cacheKey = searchText.toLowerCase();
  const cached = youtubeCache.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return res.json({ videos: cached.videos, cached: true });
  }

  try {
    const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
    searchUrl.search = new URLSearchParams({
      part: "snippet", type: "video", maxResults: "3", q: searchText, key: apiKey,
    }).toString();
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) {
      return res.status(searchRes.status).json({ error: "YouTube search failed.", detail: (await searchRes.text()).slice(0, 300) });
    }
    const ids = ((await searchRes.json()).items || []).map((i) => i.id?.videoId).filter(Boolean);
    if (!ids.length) {
      youtubeCache.set(cacheKey, { cachedAt: Date.now(), videos: [] });
      return res.json({ videos: [], cached: false });
    }

    const detailUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
    detailUrl.search = new URLSearchParams({
      part: "snippet,contentDetails,statistics", id: ids.join(","), key: apiKey,
    }).toString();
    const detailRes = await fetch(detailUrl);
    if (!detailRes.ok) {
      return res.status(detailRes.status).json({ error: "YouTube details failed.", detail: (await detailRes.text()).slice(0, 300) });
    }
    const videos = ((await detailRes.json()).items || []).map((v) => ({
      videoId: v.id,
      title: v.snippet?.title || "",
      channel: v.snippet?.channelTitle || "",
      length: formatIsoDuration(v.contentDetails?.duration),
      viewsCount: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null,
      publishedAt: v.snippet?.publishedAt || null,
    }));
    youtubeCache.set(cacheKey, { cachedAt: Date.now(), videos });
    return res.json({ videos, cached: false });
  } catch (err) {
    return res.status(502).json({ error: "Failed to reach YouTube.", detail: err instanceof Error ? err.message : String(err) });
  }
});

// Home address -> coordinates (UAE only), used to sort local hills by distance
const homeCache = new Map();
app.get("/api/geocode", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) return res.status(400).json({ error: "Type an address or area." });
  const key = q.toLowerCase();
  if (homeCache.has(key)) return res.json(homeCache.get(key));
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&accept-language=en&limit=1&countrycodes=ae&q=${encodeURIComponent(q)}`,
      { headers: { "User-Agent": "a-hill-like-mine/1.0 (Gather the Feeds hackathon)" } }
    );
    const [hit] = r.ok ? await r.json() : [];
    if (!hit) return res.status(404).json({ error: `Couldn't find "${q}" in the UAE.` });
    const body = {
      lat: Number(hit.lat),
      lon: Number(hit.lon),
      label: hit.display_name.split(",").slice(0, 2).join(",").trim(),
    };
    homeCache.set(key, body);
    return res.json(body);
  } catch (err) {
    return res.status(502).json({ error: "Address lookup failed.", detail: String(err) });
  }
});

// Short factual description for any typed climb: Wikipedia summary, only when the article is a mapped place
const describeCache = new Map();
const GENERIC_WORDS = new Set([
  "hike", "hiking", "trail", "trails", "climb", "climbing", "road", "pass", "mount", "mountain",
  "peak", "south", "north", "east", "west", "from", "the", "via", "loop", "route", "track", "cycling", "running",
]);

app.get("/api/describe", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) return res.json({ description: null });
  const key = q.toLowerCase();
  if (describeCache.has(key)) return res.json(describeCache.get(key));
  const headers = { "User-Agent": "a-hill-like-mine/1.0 (Gather the Feeds hackathon)" };
  let body = { description: null };
  try {
    const search = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=1&srsearch=${encodeURIComponent(q)}`,
      { headers }
    ).then((r) => r.json());
    const title = search?.query?.search?.[0]?.title;
    const words = key.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3 && !GENERIC_WORDS.has(w));
    if (title && words.some((w) => title.toLowerCase().includes(w))) {
      const summary = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`,
        { headers }
      ).then((r) => r.json());
      if (summary?.type === "standard" && summary.coordinates && summary.extract) {
        const sentences = summary.extract.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || [summary.extract];
        let text = "";
        for (const s of sentences.slice(0, 3)) {
          if (text && (text + s).length > 420) break;
          text += s;
        }
        body = {
          description: text.trim(),
          source: "Wikipedia",
          url: summary.content_urls?.desktop?.page ?? null,
          title: summary.title,
        };
      }
    }
    describeCache.set(key, body);
    return res.json(body);
  } catch (err) {
    return res.json({ description: null, detail: String(err) });
  }
});

app.get("/api/oriane/clips", async (req, res) => {
  const apiKey = process.env.ORIANE_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "Oriane API key is not connected yet.",
      code: "ORIANE_KEY_MISSING",
    });
  }

  const q = String(req.query.q || "").trim();
  const sport = String(req.query.sport || "").trim().toLowerCase();
  const captions = q.split("|").map((v) => v.trim()).filter(Boolean);
  const sportHashtags = SPORT_HASHTAGS[sport];
  const hashtag = String(req.query.hashtag || "").trim();
  const area = req.query.area === "1";
  const wantNearby = area && req.query.nearby === "1";
  const limit = Math.min(area ? 12 : 8, Math.max(1, Number(req.query.limit || 4)));

  if (!q && !hashtag) {
    return res.status(400).json({ error: "Provide q or hashtag query parameter." });
  }

  const cacheKey = `${sport}|${q.toLowerCase()}|${hashtag.toLowerCase()}|${limit}|${area}|${wantNearby}`;
  const cached = clipCache.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return res.json({ ...cached.body, cached: true });
  }

  // A typed route like "Cathedral Peak South Africa" rarely appears word-for-word in captions,
  // so for single-phrase searches retry with trailing words dropped ("Cathedral Peak").
  const words = captions.length === 1 ? captions[0].split(/[\s,]+/).filter(Boolean) : [];
  const attempts = [captions];
  for (let n = words.length - 1; n >= 2; n--) attempts.push([words.slice(0, n).join(" ")]);

  try {
    let clips = [];
    let matchedQuery = q;
    for (const attempt of attempts) {
      const filters = {};
      if (attempt.length) {
        filters.caption = {
          includesExactly: { values: attempt, operator: "or" },
        };
      }
      // Sport mode: the place must be named in the caption AND the post tagged with the sport
      if (sportHashtags && attempt.length) {
        filters.hashtags = {
          includesFuzzy: { values: sportHashtags, operator: "or" },
        };
      } else if (hashtag) {
        filters.hashtags = {
          includesFuzzy: { values: [hashtag], operator: "or" },
        };
      }
      const op = sportHashtags && attempt.length ? "and" : "or";
      if (area && attempt.length === 1) {
        // Typed searches: fetch a wider pool (caption + exact hashtag), then keep only posts about the place
        const phrase = attempt[0];
        // The other apostrophe style gets its own search, so it adds posts without crowding out the usual ones
        const extra = apos(attempt).filter((v) => !attempt.includes(v));
        const inField = (field) =>
          sportHashtags && process.env.ORIANE_DEEP_SEARCH === "1"
            ? orianeSearch(apiKey, { [field]: { includesExactly: { values: apos(attempt), operator: "or" } } }, "and", 25, "full")
            : [];
        const [byPhrase, byOtherApostrophe, byTag, byWords, bySpoken, byOnScreen, byLocation] = await Promise.all([
          orianeSearch(apiKey, filters, op, 20),
          extra.length
            ? orianeSearch(apiKey, { ...filters, caption: { includesExactly: { values: extra, operator: "or" } } }, op, 12)
            : [],
          sportHashtags
            ? orianeSearch(
                apiKey,
                {
                  hashtags: {
                    includesFuzzy: { values: [phrase.toLowerCase().replace(/[^a-z0-9]/g, "")], operator: "or" },
                  },
                },
                "and",
                12
              )
            : [],
          sportHashtags
            ? orianeSearch(apiKey, { caption: { includesExactly: { values: apos(attempt), operator: "or" } } }, "and", 25)
            : [],
          inField("transcript"),
          inField("onScreenText"),
          inField("locationName"),
        ]);
        // The sport word has to sit close to the place name, not elsewhere in a long travel caption
        const nameRe = new RegExp(attempt[0].replace(/[’']/g, "'").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
        const described = byWords.filter((c) => {
          const text = (c.caption || "").replace(/’/g, "'");
          if (NOT_SELF_POWERED.test(text) || PROMO.test(text)) return false;
          return [...text.matchAll(nameRe)].some((m) =>
            DOING_WORDS[sport].test(text.slice(Math.max(0, m.index - 80), m.index + m[0].length + 80))
          );
        });
        const byCaption = [...byPhrase, ...byOtherApostrophe];
        const seen = new Set();
        clips = [...byCaption, ...described, ...byTag]
          .filter((c) => !seen.has(c.id) && seen.add(c.id))
          .filter((c) => aboutPlace(c, phrase, sport) && !OFF_TOPIC.test(c.caption || ""))
          .filter((c) => {
            const k = (c.caption || "").slice(0, 80).toLowerCase();
            return !k || (!seen.has(k) && seen.add(k));
          })
          .filter((c) => !sportHashtags || byCaption.includes(c) || described.includes(c) || SPORT_WORDS[sport].test(c.caption));
        if (sportHashtags) {
          // Posts that say the name out loud, show it on screen or are location-tagged there
          const heard = [
            ...bySpoken.map((c) => ({ c, kind: "spoken", text: c.spoken })),
            ...byOnScreen.map((c) => ({ c, kind: "onscreen", text: c.onScreen })),
            ...byLocation.map((c) => ({ c, kind: "location", text: c.locationName })),
          ];
          for (const { c, kind, text } of heard) {
            if (seen.has(c.id)) continue;
            const evidence = heardAbout(c, kind, text, attempt[0], sport);
            if (!evidence) continue;
            const k = (c.caption || "").slice(0, 80).toLowerCase();
            const said = kind === "location" ? "" : `said:${evidence.toLowerCase()}`;
            if ((k && seen.has(k)) || (said && seen.has(said))) continue;
            seen.add(c.id);
            if (k) seen.add(k);
            if (said) seen.add(said);
            clips.push({ ...c, foundBy: kind, evidence });
          }
        }
        clips.sort((x, y) => (y.viewsCount || 0) - (x.viewsCount || 0));
      } else {
        clips = await orianeSearch(apiKey, filters, op, limit);
      }
      matchedQuery = attempt.join(" | ");
      if (clips.length) break;
    }
    clips = clips.map(({ spoken, onScreen, locationName, ...c }) => ({ ...c, foundBy: c.foundBy || "caption" }));

    // Nothing about the sport: say how many posts name the place at all, so an empty panel is explained
    let namedElsewhere = 0;
    if (area && sportHashtags && !clips.length && captions.length === 1)
      namedElsewhere = (
        await orianeSearch(apiKey, { caption: { includesExactly: { values: apos(captions), operator: "or" } } }, "and", 20)
      ).length;

    // Area mode (typed searches): also pull sport-tagged posts geotagged around the place,
    // so hikes in the same area are found even when the caption never names it.
    let place = null;
    if (area && sportHashtags) {
      place = (await geocode(q)) || (matchedQuery !== q ? await geocode(matchedQuery) : null);
      if (place && wantNearby) {
        const nearby = await orianeSearch(
          apiKey,
          {
            locationCoordinates: { includes: { values: [place.box] } },
            hashtags: { includesFuzzy: { values: sportHashtags, operator: "or" } },
          },
          "and",
          limit
        );
        const seen = new Set(clips.map((c) => c.id));
        for (const c of nearby)
          if (!seen.has(c.id) && NEARBY_WORDS[sport].test(c.caption) && !isListicle(c.caption))
            clips.push({ ...c, foundBy: "nearby" });
      }
      // Keep every clip but vary the order: take creators in turns, most viewed first
      const byCreator = new Map();
      for (const c of clips.sort((x, y) => (y.viewsCount || 0) - (x.viewsCount || 0))) {
        const key = c.creatorHandle || c.creatorName;
        if (!byCreator.has(key)) byCreator.set(key, []);
        byCreator.get(key).push(c);
      }
      const queues = [...byCreator.values()];
      clips = [];
      while (queues.some((q) => q.length)) for (const q of queues) if (q.length) clips.push(q.shift());
    }

    const body = { clips, matchedQuery, namedElsewhere, place: place && { name: place.name } };
    clipCache.set(cacheKey, { cachedAt: Date.now(), body });
    return res.json({ ...body, cached: false });
  } catch (err) {
    return res.status(502).json({
      error: err instanceof OrianeError ? "Oriane search failed." : "Failed to reach Oriane API.",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

// Real things to watch out for, quoted word for word from Oriane posts about the route or place
const WATCH_OUT =
  /\b(start(ing)? (point|points|spot)s?|two starts|trail ?head|car ?park|parking|signs?|signage|signposted|unmarked|poorly marked|lost|wrong (turn|way|path)|confus\w*|navigat\w*|hard to find|couldn'?t find|scrambl\w*|chains|ladders?|loose|slippery|exposed|vertigo|windy|strong winds?|mist|fog|heat|sun ?(burn|screen|cream)|no shade|enough water|bring water|closed|closure|permit|knees|rescue|careful|warning|avoid|crowded|baboons?|snakes?|head ?torch|head ?lamp|underestimate|start early|go early)\b/i;
// Race reports, events and adverts mention hazards that don't apply to an everyday hike
const NOT_A_HIKE = /\b(race|racing|registered|participants|aid station|marathon|ultra|utct|clean ?up|litter|wingsuit|for sale|bedrooms?|documentary|princess|prince)\b/i;
// For posts about the exact trail, how hard it is is worth knowing too
const ROUTE_HEADS_UP = /\b(steep|toughest|hardest|difficult|challenging|technical|hands and feet|relentless|brutal)\b/i;
const tipCache = persisted("tips");

app.get("/api/oriane/tips", async (req, res) => {
  const apiKey = process.env.ORIANE_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Oriane API key is not connected yet." });
  const route = String(req.query.route || "").trim();
  const place = String(req.query.place || "").trim();
  const sport = String(req.query.sport || "").trim().toLowerCase();
  // The other ways up offered for this place: a post naming several of them isn't about one route
  const others = String(req.query.others || "")
    .split("|")
    .map((x) => x.trim())
    .filter((x) => x && x.toLowerCase() !== route.toLowerCase());
  const names = [...new Set([route, place].filter(Boolean))];
  if (!names.length) return res.status(400).json({ error: "Missing route or place." });
  const key = `v3|${sport}|${names.join("|").toLowerCase()}|${others.join("|").toLowerCase()}`;
  const hit = tipCache.get(key);
  if (hit && Date.now() - hit.at < 6 * 3600 * 1000) return res.json(hit.body);
  try {
    const tips = [];
    const seenClip = new Set();
    const seenText = new Set();
    // The route by its full name, its short name ("Platteklip") and its hashtags; then the place itself
    const short = route.replace(/\s+(gorge|path|trail|route|track|way|ridge|valley|ravine)$/i, "").trim();
    const tagOf = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
    const searches = [];
    if (route) {
      searches.push({ about: route, isRoute: true, f: { caption: { includesExactly: { values: apos([route, short]), operator: "or" } } } });
      searches.push({ about: route, isRoute: true, f: { hashtags: { includesFuzzy: { values: [...new Set([tagOf(route), tagOf(short)])], operator: "or" } } } });
    }
    if (place && place.toLowerCase() !== route.toLowerCase())
      searches.push({ about: place, isRoute: false, f: { caption: { includesExactly: { values: apos([place]), operator: "or" } } } });
    const results = await Promise.all(searches.map((x) => orianeSearch(apiKey, x.f, "and", 25).catch(() => [])));
    for (let si = 0; si < searches.length; si++) {
      const { about: routeAbout, isRoute: routeSearch } = searches[si];
      const found = results[si];
      for (const clip of found) {
        const caption = clip.caption || "";
        const prefix = caption.slice(0, 80).toLowerCase();
        if (seenClip.has(clip.id) || seenClip.has(prefix)) continue;
        seenClip.add(clip.id);
        seenClip.add(prefix);
        if (OFF_TOPIC.test(caption) || NOT_A_HIKE.test(caption)) continue;
        if (!aboutPlace(clip, routeAbout, sport) && !(routeSearch && short !== route && aboutPlace(clip, short, sport))) continue;
        const shortOf = (x) => x.replace(/\s+(gorge|path|trail|route|track|way|ridge|valley|ravine)$/i, "").trim().toLowerCase();
        const namesOther = routeSearch && others.some((o) => caption.toLowerCase().includes(shortOf(o)));
        const isRoute = routeSearch && !namesOther;
        const name = isRoute || !place ? routeAbout : place;
        if (SPORT_WORDS[sport] && !SPORT_WORDS[sport].test(caption) && !CLIMB_WORDS.test(caption)) continue;
        const sentences = caption
          .split(/(?<=[.!?])\s+|\n+|\s*[📍👉•⚠️❗]+\s*/u)
          .map((t) => t.replace(/#[\p{L}0-9_]+/gu, "").replace(/\s+/g, " ").trim())
          .filter(
            (t) =>
              t.length >= 30 &&
              t.length <= 280 &&
              (WATCH_OUT.test(t) || (isRoute && ROUTE_HEADS_UP.test(t))) &&
              !/@\w+/.test(t.slice(0, 20))
          );
        for (const text of sentences.slice(0, 2)) {
          const k = text.toLowerCase();
          if ([...seenText].some((x) => x.includes(k) || k.includes(x))) continue;
          seenText.add(k);
          tips.push({ text, about: name, clip, isRoute });
        }
      }
    }
    const body = { tips: [...tips.filter((t) => t.isRoute).slice(0, 5), ...tips.filter((t) => !t.isRoute)].slice(0, 8) };
    tipCache.set(key, { at: Date.now(), body });
    return res.json(body);
  } catch (err) {
    return res.status(502).json({ error: "Oriane search failed.", detail: err instanceof Error ? err.message : String(err) });
  }
});

class OrianeError extends Error {}

async function orianeSearch(apiKey, filters, operator, limit, projection = "basic") {
  const upstream = await fetch(
    `https://connect.oriane.xyz/rest/contents/search?limit=${limit}&projection=${projection}&sort=viewsCount:desc`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ operator, filters }),
    }
  );
  if (!upstream.ok) throw new OrianeError((await upstream.text()).slice(0, 300));
  const payload = await upstream.json();
  return (payload?.data?.results ?? []).map(normalizeClip);
}

// Find a typed place on OpenStreetMap; search box is at least ~13 km around it, at most ~55 km
const geoCache = new Map();
async function geocode(text) {
  const key = text.toLowerCase();
  if (geoCache.has(key)) return geoCache.get(key);
  let place = null;
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&accept-language=en&limit=5&q=${encodeURIComponent(text)}`,
      { headers: { "User-Agent": "a-hill-like-mine/1.0 (Gather the Feeds hackathon)" } }
    );
    const hits = r.ok ? await r.json() : [];
    // A mountain, pass or cliff beats a school or hotel named after it
    const isNature = (h) => h.class === "natural" || /^(peak|volcano|saddle|mountain_pass|ridge)$/.test(h.type);
    const norm = (x) => String(x).toLowerCase().replace(/[^\p{L}0-9]/gu, "");
    const isExact = (h) => norm(h.display_name.split(",")[0]) === norm(text);
    // Only among results about as well known as the top one (not a footpath named after a ski resort)
    const known = hits.filter((h) => Number(h.importance || 0) >= Number(hits[0]?.importance || 0) * 0.5);
    const hit =
      known.find((h) => isNature(h) && isExact(h)) || known.find(isExact) || known.find(isNature) || hits[0];
    if (hit) {
      const lat = Number(hit.lat);
      const lon = Number(hit.lon);
      const [s, n, w, e] = (hit.boundingbox || []).map(Number);
      const halfLat = Math.min(0.5, Math.max(0.12, (n - s) / 2 || 0));
      const halfLon = Math.min(0.5, Math.max(0.12, (e - w) / 2 || 0));
      place = {
        lat,
        lon,
        nature: isNature(hit) || isExact(hit) || hit.class === "place",
        country: hit.display_name.split(",").pop().trim(),
        name: hit.display_name.split(",").slice(0, 2).join(",").trim(),
        box: {
          minLatitude: lat - halfLat,
          maxLatitude: lat + halfLat,
          minLongitude: lon - halfLon,
          maxLongitude: lon + halfLon,
        },
      };
    }
  } catch {
    place = null;
  }
  geoCache.set(key, place);
  return place;
}

app.use(
  express.static(distDir, {
    setHeaders: (res, file) => {
      if (file.endsWith(".html") || file.endsWith(".webmanifest")) res.setHeader("Cache-Control", "no-cache");
    },
  })
);
// ---- Approximate hill profile for any typed climb ----
// Find the place, look for the lowest routable start around it, route up to it by bike or on foot,
// then read heights along that route from SRTM satellite data.
const profileCache = persisted("profiles");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastTopo = 0;
async function heights(points) {
  const out = [];
  for (let i = 0; i < points.length; i += 100) {
    const wait = lastTopo + 1100 - Date.now();
    if (wait > 0) await sleep(wait);
    lastTopo = Date.now();
    const locs = points.slice(i, i + 100).map(([la, lo]) => `${la.toFixed(5)},${lo.toFixed(5)}`).join("|");
    const r = await fetch(`https://api.opentopodata.org/v1/eudem25m,srtm30m?locations=${locs}`);
    if (!r.ok) throw new Error(`Height data unavailable (${r.status})`);
    const j = await r.json();
    out.push(...j.results.map((x) => x.elevation));
  }
  return out;
}
const toRad = (d) => (d * Math.PI) / 180;
function kmBetween([a, b], [c, d]) {
  const x = Math.sin(toRad(c - a) / 2) ** 2 + Math.cos(toRad(a)) * Math.cos(toRad(c)) * Math.sin(toRad(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}
function offset([lat, lon], km, bearingDeg) {
  const b = toRad(bearingDeg);
  return [lat + (km / 111.2) * Math.cos(b), lon + (km / (111.2 * Math.cos(toRad(lat)))) * Math.sin(b)];
}
function resample(path, n) {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + kmBetween(path[i - 1], path[i]));
  const total = cum[cum.length - 1];
  const pts = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const d = (total * k) / (n - 1);
    while (j < path.length - 1 && cum[j] < d) j++;
    const f = (d - cum[j - 1]) / Math.max(1e-9, cum[j] - cum[j - 1]);
    pts.push([path[j - 1][0] + f * (path[j][0] - path[j - 1][0]), path[j - 1][1] + f * (path[j][1] - path[j - 1][1])]);
  }
  return { pts, total };
}


const UA = { "User-Agent": "a-hill-like-mine/1.0 (Gather the Feeds hackathon)" };
// Easier grades are the popular ones; the hardest grades are scrambles and rock climbs
const SAC_RANK = { hiking: 0, mountain_hiking: 1, demanding_mountain_hiking: 2, alpine_hiking: 3 };

// Join a route's ways end to end into continuous lines
function chainWays(ways) {
  const chains = ways.map((w) => [...w]);
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < chains.length && !merged; i++)
      for (let j = i + 1; j < chains.length && !merged; j++) {
        const a = chains[i], b = chains[j];
        let c = null;
        if (a[a.length - 1] === b[0]) c = [...a, ...b.slice(1)];
        else if (a[a.length - 1] === b[b.length - 1]) c = [...a, ...[...b].reverse().slice(1)];
        else if (a[0] === b[b.length - 1]) c = [...b, ...a.slice(1)];
        else if (a[0] === b[0]) c = [...[...b].reverse(), ...a.slice(1)];
        if (c) {
          chains.splice(j, 1);
          chains[i] = c;
          merged = true;
        }
      }
  }
  return chains;
}

// Named trails mapped on the mountain itself (e.g. Platteklip Gorge on Table Mountain)
async function namedTrails(top, sport) {
  let data = null;
  for (const half of [0.02, 0.012, 0.007]) {
    const bbox = [top[1] - half, top[0] - half, top[1] + half, top[0] + half].map((x) => x.toFixed(5)).join(",");
    const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${bbox}`, { headers: UA });
    if (r.ok) {
      data = await r.json();
      break;
    }
    if (r.status !== 400) return [];
  }
  if (!data) return [];
  const nodes = new Map();
  const ways = new Map();
  const add = (els) => {
    for (const e of els) {
      if (e.type === "node") nodes.set(e.id, [e.lat, e.lon]);
      else if (e.type === "way") ways.set(e.id, e);
    }
  };
  add(data.elements);
  const trailWay = (w) =>
    ["path", "footway", "steps", "track", "bridleway"].includes(w.tags?.highway) &&
    !/difficult_alpine|demanding_alpine/.test(w.tags?.sac_scale || "");
  const groups = new Map();
  const relations = data.elements.filter(
    (e) => e.type === "relation" && ["hiking", "foot", "running"].includes(e.tags?.route) && e.tags?.name
  );
  const full = await Promise.all(
    relations.slice(0, 10).map((rel, i) =>
      sleep(i * 150)
        .then(() => fetch(`https://api.openstreetmap.org/api/0.6/relation/${rel.id}/full.json`, { headers: UA }))
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
    )
  );
  relations.slice(0, 10).forEach((rel, i) => {
    if (!full[i]) return;
    add(full[i].elements);
    const ids = rel.members.filter((m) => m.type === "way").map((m) => m.ref);
    const ws = ids.map((id) => ways.get(id)).filter((w) => w && trailWay(w));
    if (ws.length) groups.set(rel.tags.name.toLowerCase(), { name: rel.tags.name, ways: ws, curated: true });
  });
  for (const w of ways.values()) {
    const name = w.tags?.name;
    if (!name || !trailWay(w)) continue;
    const k = name.toLowerCase();
    if (groups.get(k)?.curated) continue;
    if (!groups.has(k)) groups.set(k, { name, ways: [] });
    groups.get(k).ways.push(w);
  }
  const out = [];
  for (const g of groups.values()) {
    const chains = chainWays(g.ways.map((w) => w.nodes)).map((ids) => ids.map((id) => nodes.get(id)).filter(Boolean));
    let best = null;
    for (const c of chains) {
      if (c.length < 2) continue;
      const gap = Math.min(...c.map((p) => kmBetween(p, top)));
      if (!best || gap < best.gap) best = { gap, path: c };
    }
    if (!best || best.gap > 1) continue;
    const sac = Math.max(0, ...g.ways.map((w) => SAC_RANK[w.tags?.sac_scale] ?? 1));
    out.push({ name: g.name, curated: !!g.curated, sac, ...best });
  }
  return out;
}

async function measureClimb(q, sport) {
  // "Alto de l'Angliru" may be mapped as "Angliru": also try without leading/trailing words
  const words = q.split(/\s+/).filter(Boolean);
  const tries = [q];
  for (let i = 1; i < words.length; i++) tries.push(words.slice(i).join(" "));
  for (let n = words.length - 1; n >= 1; n--) tries.push(words.slice(0, n).join(" "));
  let place = null;
  for (const t of tries) {
    const hit = await geocode(t);
    if (hit && !place) place = hit;
    if (hit?.nature) {
      place = hit;
      break;
    }
  }
  if (!place) return { error: "Could not find this place on the map." };
  const top = [place.lat, place.lon];
  const radii = sport === "cycling" ? [4, 8, 12, 16, 20] : [1.5, 3, 4.5, 6, 8];
  const ring = radii.flatMap((r) => Array.from({ length: 12 }, (_, i) => offset(top, r, i * 30)));
  const [topM, ...ringM] = await heights([top, ...ring]);
  if (topM == null) return { error: "No height data for this place." };
  // Road cyclists ride roads: the car network keeps them off MTB tracks straight up ski slopes
  const profile = sport === "cycling" ? "car" : "foot";
  // Try starts at every distance (the lowest point on each ring), not just the far-away valleys
  const all = ring
    .map((p, i) => ({ p, m: ringM[i], r: radii[Math.floor(i / 12)], side: Math.floor((i % 12) / 3) }))
    .filter((c) => c.m != null && c.m < topM - 50);
  const perRing = radii
    .flatMap((r) =>
      [0, 1, 2, 3].map((side) => all.filter((c) => c.r === r && c.side === side).sort((a, b) => a.m - b.m)[0])
    )
    .filter(Boolean);
  const candidates = [...new Set([...perRing, ...[...all].sort((a, b) => a.m - b.m).slice(0, 4)])];
  const typical = sport === "cycling" ? 6 : sport === "running" ? 10 : 15;
  const apiKey = process.env.ORIANE_API_KEY;
  const placeWords = q.split(/[\s,]+/).slice(0, 2).join(" ").toLowerCase();
  const placeTag = placeWords.replace(/[^a-z0-9]/g, "");
  // Real Oriane clips that name this trail or start, and the place itself
  async function countClips(name, needPlace) {
    if (!apiKey || !name || !SPORT_HASHTAGS[sport]) return undefined;
    try {
      const found = await orianeSearch(
        apiKey,
        {
          caption: { includesExactly: { values: apos([name]), operator: "or" } },
          hashtags: { includesFuzzy: { values: SPORT_HASHTAGS[sport], operator: "or" } },
        },
        "and",
        15
      );
      if (process.env.DEBUG_PROFILE) console.error("clips", name, found.length);
      return found.filter(
        (c) =>
          !needPlace ||
          (c.caption || "").toLowerCase().includes(placeWords) ||
          (c.hashtags || []).some((h) => String(h).toLowerCase().includes(placeTag))
      ).length;
    } catch {
      return undefined;
    }
  }

  let trailOpts = [];
  if (sport !== "cycling") {
    let trails = [];
    try {
      trails = await namedTrails(top, sport);
    } catch {
      /* fall back to routing from the valleys */
    }
    const asRoutes = trails.map((t) => {
      let km = 0;
      for (let i = 1; i < t.path.length; i++) km += kmBetween(t.path[i - 1], t.path[i]);
      const label = /\b(trail|path|track|route|way)$/i.test(t.name) ? t.name : `${t.name} trail`;
      return { km, path: t.path, via: `the ${label} as mapped on OpenStreetMap`, uphill: true };
    });
    const picks = await measureMany(asRoutes);
    const measured = trails.map((t, i) => ({ t, pick: picks[i] })).filter((m) => m.pick);
    // Keep trails that reach the top and climb most of the mountain, not ones that cross its side
    const roof = Math.max(topM, ...measured.map((m) => m.pick.E[m.pick.E.length - 1]));
    const biggest = Math.max(0, ...measured.map((m) => m.pick.gain));
    measured.splice(
      0,
      measured.length,
      ...measured.filter((m) => m.pick.E[m.pick.E.length - 1] >= roof - 150 && m.pick.gain >= biggest * 0.4)
    );
    if (process.env.DEBUG_PROFILE)
      console.error(measured.map(({ t, pick }) => [t.name, t.sac, t.curated, Math.round(pick.gain), pick.dist.toFixed(1)]));
    // Most likely popular first: curated routes, easier grades, then the bigger climbs
    measured.sort((a, b) => b.t.curated - a.t.curated || a.t.sac - b.t.sac || b.pick.gain - a.pick.gain);
    const shortlist = measured.slice(0, 6);
    await Promise.all(shortlist.map(async (m) => (m.clips = await countClips(m.t.name, false))));
    shortlist.sort(
      (a, b) => (b.clips ?? 0) - (a.clips ?? 0) || b.t.curated - a.t.curated || a.t.sac - b.t.sac || b.pick.gain - a.pick.gain
    );
    trailOpts = shortlist.slice(0, 3).map((m) => ({ ...shape(m.pick), routeName: m.t.name, clipCount: m.clips }));
    if (trailOpts.length >= 3) return { name: place.name, country: place.country, ...trailOpts[0], options: trailOpts };
  }
  const routes = [];
  let rateLimited = false;
  const queue = [...candidates];
  const worker = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) await routeFrom(c);
  };
  await Promise.all([worker(), worker(), worker()]);
  async function routeFrom(c) {
    try {
      let r;
      // The free routing server rate-limits bursts: wait and try again rather than lose this start
      for (let attempt = 0; attempt < 4; attempt++) {
        r = await fetch(
          `https://routing.openstreetmap.de/routed-${profile}/route/v1/driving/${c.p[1]},${c.p[0]};${top[1]},${top[0]}?overview=full&geometries=geojson&steps=true`,
          { headers: { "User-Agent": "a-hill-like-mine/1.0 (Gather the Feeds hackathon)" } }
        );
        if (r.status !== 429) break;
        await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
      }
      if (r.status === 429) rateLimited = true;
      const j = r.ok ? await r.json() : null;
      const route = j?.routes?.[0];
      const snap = j?.waypoints?.[1]?.distance ?? 1e9;
      if (process.env.DEBUG_PROFILE) console.error("route", c.r, c.m, r.status, route && Math.round(route.distance), Math.round(snap));
      if (!route || snap > 5000) return;
      const km = route.distance / 1000;
      if (km > c.r * 3 + 3) return;
      // The named path that makes up most of the way (e.g. "Cathedral Peak Trail")
      const byName = new Map();
      for (const st of route.legs?.[0]?.steps || [])
        if (st.name) byName.set(st.name, (byName.get(st.name) || 0) + st.distance);
      const [mainName, mainM] = [...byName].sort((a, b) => b[1] - a[1])[0] || [];
      const pathName = mainName && mainM >= route.distance * 0.3 ? mainName : undefined;
      routes.push({ c, km, snap, pathName, path: route.geometry.coordinates.map(([lo, la]) => [la, lo]) });
    } catch {
      /* try the next start */
    }
  }
  let via = sport === "cycling" ? "the nearest paved road" : "the nearest footpath";
  // Prefer routes that reach the top; otherwise use the one that gets closest
  if (routes.some((r) => r.snap <= 1500)) routes.splice(0, routes.length, ...routes.filter((r) => r.snap <= 1500));
  else if (routes.length) {
    const closest = Math.min(...routes.map((r) => r.snap));
    routes.splice(0, routes.length, ...routes.filter((r) => r.snap <= closest + 500));
  }
  // Where the mapped path ends short of the top (or doesn't connect to it), finish with a straight line
  for (const r of routes) {
    r.via = via;
    if (r.snap > 150) {
      r.path = [...r.path, top];
      r.via = `${via}, then a straight line over the terrain for the last ${(r.snap / 1000).toFixed(1)} km, where the mapped paths don't reach the top`;
    }
  }
  const straightLine = () => {
    // Biggest climb that is no more than twice the sport's usual gradient
    const scored = all.map((c) => ({ c, g: ((topM - c.m) / (c.r * 1000)) * 100 }));
    const line = (
      scored.filter((x) => x.g <= typical * 2).sort((a, b) => a.c.m - b.c.m)[0] ??
      scored.sort((a, b) => a.g - b.g)[0]
    )?.c;
    return line ? [{ c: line, km: line.r, path: [line.p, top], via: STRAIGHT }] : [];
  };
  const STRAIGHT = "a straight line over the terrain, because no mapped path reaches the top";
  if (!routes.length) {
    routes.push(...straightLine());
    via = STRAIGHT;
    if (!routes.length && !trailOpts.length) return { error: "Could not find a way up to this place on the map." };
  }

  async function measure(list) {
    return dedupe((await measureMany(list)).filter(Boolean));
  }

  // All routes' points go to the height service together: far fewer (rate-limited) calls
  async function measureMany(list) {
    const preps = list.map((r) => {
      const n = Math.min(200, Math.max(30, Math.round(r.km / 0.1)));
      return { r, n, ...resample(r.path, n) };
    });
    const all = preps.length ? await heights(preps.flatMap((p) => p.pts)) : [];
    let k = 0;
    return preps.map((p) => {
      const raw = all.slice(k, (k += p.pts.length));
      return finish(p.r, p.n, p.pts, p.total, raw);
    });
  }

  function finish(r, n, pts, total, raw) {
    {
      if (raw.some((x) => x == null)) return null;
      // Trails can be drawn top-down: walk them uphill
      if (r.uphill && raw[0] > raw[raw.length - 1]) {
        raw.reverse();
        pts.reverse();
      }
      const E = raw.map((_, i) => {
        const w = raw.slice(Math.max(0, i - 2), i + 3);
        return w.reduce((s, x) => s + x, 0) / w.length;
      });
      const hi = E.indexOf(Math.max(...E));
      // The final climb to the top: walk back from the top and stop at the first real dip (over 60 m)
      let lo = hi;
      for (let i = hi; i >= 0; i--) {
        if (E[i] < E[lo]) lo = i;
        if (E[i] > E[lo] + 60) break;
      }
      const step = total / (n - 1);
      // Start where the climbing starts, not on the flat valley road leading to it
      const win = Math.max(1, Math.round(1 / step));
      const minGrade = sport === "cycling" ? 3 : 5;
      while (lo + win < hi && ((E[lo + win] - E[lo]) / (win * step * 1000)) * 100 < minGrade) lo++;
      const gain = E[hi] - E[lo];
      const dist = (hi - lo) * step;
      if (dist < 0.3 || gain < 40) return null;
      // Favour the direct route people actually use: big climb, at a gradient typical for the sport
      const grade = (gain / (dist * 1000)) * 100;
      const score = gain * Math.min(1, grade / typical);
      return { score, gain, dist, E: E.slice(lo, hi + 1), pts: pts.slice(lo, hi + 1), step, via: r.via || via, pathName: r.pathName };
    }
  }

  function dedupe(picks) {
    picks.sort((a, b) => b.score - a.score);
    // Drop near-duplicates (same start, or the same climb reached a slightly different way)
    const distinct = [];
    for (const p of picks) {
      // Also the same climb with a long valley run-in tacked on: most of it runs along a kept route
      const alongside = (d) =>
        p.pts.filter((q) => d.pts.some((x) => kmBetween(x, q) < 0.2)).length / p.pts.length > 0.35;
      const same = distinct.some(
        (d) =>
          kmBetween(d.pts[0], p.pts[0]) < 1 ||
          (Math.abs(d.dist - p.dist) < 0.6 && Math.abs(d.gain - p.gain) < 60) ||
          alongside(d)
      );
      if (!same) distinct.push(p);
    }
    return distinct.length ? distinct : null;
  }

  // Measure the two most direct routes, the two with the lowest starts, and one more
  const shortest = [...routes].sort((a, b) => a.km - b.km).slice(0, 4);
  const lowest = [...routes].sort((a, b) => a.c.m - b.c.m).slice(0, 2);
  let best = await measure([...new Set([...shortest, ...lowest, ...routes])].slice(0, 8));
  // A path that stops short of the top and far below it is no good: use the straight line instead
  if (!best) {
    const line = straightLine();
    const alt = line.length ? await measure(line) : null;
    if (alt) {
      best = alt;
      via = STRAIGHT;
    }
  }
  // Named trails come first; routes found from the valleys fill the gaps (never a straight-line guess
  // next to a real trail, and never a trail that only climbs a small part of the mountain)
  if (trailOpts.length) {
    const top = Math.max(...trailOpts.map((o) => o.elevationGainM), ...(best || []).map((p) => p.gain));
    trailOpts = trailOpts.filter((o) => o.elevationGainM >= top * 0.4);
    best = (best || [])
      .filter((p) => p.gain >= top * 0.4 && !(trailOpts.length && /straight line/.test(p.via)))
      .filter((p) => !trailOpts.some((o) => kmBetween(o.start, p.pts[0]) < 1))
      .slice(0, 3 - trailOpts.length);
    if (!trailOpts.length && !best.length) best = null;
  }
  if (!best && !trailOpts.length) return { error: "The route found here does not climb enough to profile." };
  best = best || [];
  const options = [];
  for (const pick of best.slice(0, 5)) {
    if (options.length >= 3) break;
    let startName = "";
    try {
      await new Promise((r) => setTimeout(r, 1100));
      const [la, lo] = pick.pts[0];
      const g = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&accept-language=en&zoom=${sport === "cycling" ? 14 : 17}&lat=${la}&lon=${lo}`,
        { headers: { "User-Agent": "a-hill-like-mine/1.0 (Gather the Feeds hackathon)" } }
      ).then((r) => r.json());
      const a = g?.address || {};
      const suburb = /ward|municipality|district/i.test(a.suburb || "") ? "" : a.suburb;
      startName =
        sport === "cycling"
          ? a.village || a.town || a.city || a.hamlet || suburb || g?.name || ""
          : g?.name || a.neighbourhood || a.hamlet || a.village || suburb || a.road || a.town || "";
    } catch {
      /* the start just goes unnamed */
    }
    // Two ways up from the same village are one choice for the user
    if (startName && options.some((o) => o.startName === startName)) continue;
    const routeName = sport !== "cycling" && pick.pathName && !/straight line/.test(pick.via) ? pick.pathName : undefined;
    options.push({ ...shape(pick), startName, ...(routeName && { routeName }) });
  }
  // How many real Oriane clips name each route (or its start) and the place itself
  await Promise.all(
    options.map(async (o) => (o.clipCount = await countClips(o.routeName || o.startName, !o.routeName)))
  );
  options.unshift(...trailOpts);
  // Routes lost to rate limiting: show this result but don't keep it, so the next search tries again
  return { name: place.name, country: place.country, ...options[0], options, ...(rateLimited && { partial: true }) };

  function shape(pick) {
  const { E, pts, step, gain, dist } = pick;
  const win = Math.max(1, Math.round(0.5 / step));
  let maxGrade = 0;
  for (let i = 0; i + win < E.length; i++) maxGrade = Math.max(maxGrade, ((E[i + win] - E[i]) / (win * step * 1000)) * 100);
  const nOut = Math.min(26, Math.max(8, Math.round(dist) + 1));
  const profileMeters = Array.from({ length: nOut }, (_, k) => {
    const x = (k * (E.length - 1)) / (nOut - 1);
    const i = Math.floor(x);
    const v = i + 1 < E.length ? E[i] + (x - i) * (E[i + 1] - E[i]) : E[i];
    return Math.round(v - E[0]);
  });
  return {
    distanceKm: +dist.toFixed(1),
    elevationGainM: Math.round(gain),
    avgGradePct: +((gain / (dist * 1000)) * 100).toFixed(1),
    maxGradePct: +maxGrade.toFixed(1),
    summitM: Math.round(E[E.length - 1]),
    start: pts[0].map((x) => +x.toFixed(5)),
    profileMeters,
    via: pick.via,
  };
  }
}

const PROFILE_TTL = 7 * 24 * 3600 * 1000;
app.get("/api/profile", async (req, res) => {
  const q = String(req.query.q || "").trim();
  const sport = String(req.query.sport || "hiking").toLowerCase();
  if (!q) return res.status(400).json({ error: "Type a climb or trail." });
  const key = `${sport}|${q.toLowerCase()}`;
  const hit = profileCache.get(key);
  if (hit && Date.now() - hit.at < PROFILE_TTL) return res.json(hit.body);
  try {
    const body = await measureClimb(q, sport);
    if (!body.error && !body.partial) profileCache.set(key, { at: Date.now(), body });
    return res.status(body.error ? 404 : 200).json(body);
  } catch (err) {
    return res.status(502).json({ error: err instanceof Error ? err.message : "Could not measure this climb." });
  }
});

app.get("*", (_req, res) => {
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(distDir, "index.html"));
});

const WARM = [
  ["Table Mountain", "hiking"],
  ["Kilimanjaro", "hiking"],
  ["Ben Nevis", "hiking"],
  ["Snowdon", "hiking"],
  ["Cathedral Peak South Africa", "hiking"],
  ["Jebel Shams", "hiking"],
  ["Table Mountain", "running"],
  ["Col du Galibier", "cycling"],
  ["Alpe d'Huez", "cycling"],
  ["Mont Ventoux", "cycling"],
];
async function warmUp() {
  for (const [q, sport] of WARM) {
    const key = `${sport}|${q.toLowerCase()}`;
    if (profileCache.get(key) && Date.now() - profileCache.get(key).at < PROFILE_TTL) continue;
    try {
      const body = await measureClimb(q, sport);
      if (!body.error && !body.partial) profileCache.set(key, { at: Date.now(), body });
    } catch {
      /* warm the next one */
    }
  }
}

app.listen(port, "0.0.0.0", () => {
  console.log(`A Hill Like Mine serving on http://0.0.0.0:${port}`);
  if (!process.env.NO_WARMUP) warmUp();
});
