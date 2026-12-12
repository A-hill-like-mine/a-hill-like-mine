import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "..", "dist");
const port = Number(process.env.PORT || 3100);

const app = express();
app.use(express.json());

// Cache Oriane search responses in memory so refreshing the page does not burn credits
const clipCache = new Map();
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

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
  };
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
  const limit = Math.min(area ? 12 : 8, Math.max(1, Number(req.query.limit || 4)));

  if (!q && !hashtag) {
    return res.status(400).json({ error: "Provide q or hashtag query parameter." });
  }

  const cacheKey = `${sport}|${q.toLowerCase()}|${hashtag.toLowerCase()}|${limit}|${area}`;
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
      clips = await orianeSearch(apiKey, filters, sportHashtags && attempt.length ? "and" : "or", limit);
      matchedQuery = attempt.join(" | ");
      if (clips.length) break;
    }
    clips = clips.map((c) => ({ ...c, foundBy: "caption" }));

    // Area mode (typed searches): also pull sport-tagged posts geotagged around the place,
    // so hikes in the same area are found even when the caption never names it.
    let place = null;
    if (area && sportHashtags) {
      place = (await geocode(q)) || (matchedQuery !== q ? await geocode(matchedQuery) : null);
      if (place) {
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
        for (const c of nearby) if (!seen.has(c.id)) clips.push({ ...c, foundBy: "nearby" });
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

    const body = { clips, matchedQuery, place: place && { name: place.name } };
    clipCache.set(cacheKey, { cachedAt: Date.now(), body });
    return res.json({ ...body, cached: false });
  } catch (err) {
    return res.status(502).json({
      error: err instanceof OrianeError ? "Oriane search failed." : "Failed to reach Oriane API.",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

class OrianeError extends Error {}

async function orianeSearch(apiKey, filters, operator, limit) {
  const upstream = await fetch(
    `https://connect.oriane.xyz/rest/contents/search?limit=${limit}&projection=basic&sort=viewsCount:desc`,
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
      `https://nominatim.openstreetmap.org/search?format=json&accept-language=en&limit=1&q=${encodeURIComponent(text)}`,
      { headers: { "User-Agent": "a-hill-like-mine/1.0 (Gather the Feeds hackathon)" } }
    );
    const [hit] = r.ok ? await r.json() : [];
    if (hit) {
      const lat = Number(hit.lat);
      const lon = Number(hit.lon);
      const [s, n, w, e] = (hit.boundingbox || []).map(Number);
      const halfLat = Math.min(0.5, Math.max(0.12, (n - s) / 2 || 0));
      const halfLon = Math.min(0.5, Math.max(0.12, (e - w) / 2 || 0));
      place = {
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

app.use(express.static(distDir));
app.get("*", (_req, res) => {
  res.sendFile(path.join(distDir, "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`A Hill Like Mine serving on http://0.0.0.0:${port}`);
});
