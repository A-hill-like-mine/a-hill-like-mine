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
};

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
  });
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
    return res.json({ clips: cached.clips, cached: true });
  }

  const filters = {};
  if (captions.length) {
    filters.caption = {
      includesExactly: { values: captions, operator: "or" },
    };
  }
  // Sport mode: the place must be named in the caption AND the post tagged with the sport
  if (sportHashtags && captions.length) {
    filters.hashtags = {
      includesFuzzy: { values: sportHashtags, operator: "or" },
    };
  } else if (hashtag) {
    filters.hashtags = {
      includesFuzzy: { values: [hashtag], operator: "or" },
    };
  }

  try {
    const upstream = await fetch(
      `https://connect.oriane.xyz/rest/contents/search?limit=${limit}&projection=basic&sort=viewsCount:desc`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          operator: sportHashtags && captions.length ? "and" : "or",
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
    const raw = payload?.data?.results ?? [];
    const clips = raw.map(normalizeClip);

    clipCache.set(cacheKey, { cachedAt: Date.now(), clips });
    return res.json({ clips, cached: false });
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
