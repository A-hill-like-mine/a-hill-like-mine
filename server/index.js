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
  const limit = Math.min(8, Math.max(1, Number(req.query.limit || 4)));

  if (!q && !hashtag) {
    return res.status(400).json({ error: "Provide q or hashtag query parameter." });
  }

  const cacheKey = `${sport}|${q.toLowerCase()}|${hashtag.toLowerCase()}|${limit}`;
  const cached = clipCache.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return res.json({ clips: cached.clips, matchedQuery: cached.matchedQuery, cached: true });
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

      const upstream = await fetch(
        `https://connect.oriane.xyz/rest/contents/search?limit=${limit}&projection=basic&sort=viewsCount:desc`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            operator: sportHashtags && attempt.length ? "and" : "or",
            filters,
          }),
        }
      );

      if (!upstream.ok) {
        const errText = await upstream.text();
        return res.status(upstream.status).json({
          error: "Oriane search failed.",
          detail: errText.slice(0, 300),
        });
      }

      const payload = await upstream.json();
      clips = (payload?.data?.results ?? []).map(normalizeClip);
      matchedQuery = attempt.join(" | ");
      if (clips.length) break;
    }

    clipCache.set(cacheKey, { cachedAt: Date.now(), clips, matchedQuery });
    return res.json({ clips, matchedQuery, cached: false });
  } catch (err) {
    return res.status(502).json({
      error: "Failed to reach Oriane API.",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

app.use(express.static(distDir));
app.get("*", (_req, res) => {
  res.sendFile(path.join(distDir, "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`A Hill Like Mine serving on http://0.0.0.0:${port}`);
});
