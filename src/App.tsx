import { useEffect, useMemo, useState } from "react";
import { Bike, Clock, ExternalLink, Eye, Footprints, LocateFixed, MapPin, Mountain, Play, Search, Smartphone, Video, X } from "lucide-react";
import {
  buildSessionOptions,
  ClimbProfile,
  matchLocalHills,
  MatchResult,
  Sport,
  TARGET_CLIMBS,
  TrainingSessionPlan,
  TravelMode,
} from "./data/climbs";
import type { ReactNode } from "react";
import { ElevationChart } from "./components/ElevationChart";
import { SessionRoute } from "./components/SessionRoute";
import { getFullClimbVideos, YouTubeVideo } from "./data/youtube";

interface HealthResponse {
  ok: boolean;
  orianeConnected: boolean;
  youtubeConnected?: boolean;
}

type VideoTarget = Pick<ClimbProfile, "id" | "name" | "orianeQuery" | "orianeHashtag" | "orianeCaptions"> & {
  area?: boolean;
};

const YOUTUBE_SPORT_WORDS: Record<Sport, string> = {
  cycling: "cycling",
  running: "trail run",
  hiking: "hike",
};

interface OrianeClip {
  foundBy?: "caption" | "nearby" | "spoken" | "onscreen" | "location";
  evidence?: string;
  id: string;
  platform: string;
  platformId: string;
  creatorHandle: string;
  creatorName: string;
  viewsCount: number | null;
  likesCount: number | null;
  publishedAt: string | null;
  caption: string;
  thumbnailUrl: string;
  sourceUrl: string;
}

const SPORTS: { id: Sport; label: string }[] = [
  { id: "cycling", label: "Cycling" },
  { id: "running", label: "Trail running" },
  { id: "hiking", label: "Hiking" },
];

function formatViews(n: number | null): string {
  if (n === null || Number.isNaN(n)) return "Views unavailable";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`;
  return `${n} views`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatPlatform(p: string): string {
  const lower = p.toLowerCase();
  if (lower === "tiktok") return "TikTok";
  if (lower === "instagram") return "Instagram";
  if (lower === "youtube") return "YouTube";
  return p;
}

function ClipFeedPanel({
  title,
  climb,
  sport,
  orianeConnected,
  youtubeConnected = false,
  liveYouTube = false,
}: {
  title: string;
  climb: VideoTarget;
  sport: Sport;
  orianeConnected: boolean;
  youtubeConnected?: boolean;
  liveYouTube?: boolean;
}) {
  const [clips, setClips] = useState<OrianeClip[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [matchedQuery, setMatchedQuery] = useState<string | null>(null);
  const [namedElsewhere, setNamedElsewhere] = useState(0);
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [withNearby, setWithNearby] = useState(false);
  const [visible, setVisible] = useState(climb.area ? 4 : 99);
  const [brokenThumbs, setBrokenThumbs] = useState<Set<string>>(new Set());
  const markBroken = (id: string) => setBrokenThumbs((prev) => new Set(prev).add(id));
  const withThumbs = clips.filter((c) => c.thumbnailUrl && !brokenThumbs.has(c.id));
  const shown = withThumbs.length > 0 ? withThumbs : clips;
  const hero = withThumbs.length > 0 ? withThumbs[0] : null;
  const rows = (hero ? shown.slice(1) : shown).slice(0, visible - (hero ? 1 : 0));
  const hiddenCount = shown.length - (hero ? 1 : 0) - rows.length;

  useEffect(() => {
    setClips([]);
    setMatchedQuery(null);
    setNamedElsewhere(0);
    setPlaceName(null);
    setBrokenThumbs(new Set());
    setVisible(climb.area ? 4 : 99);
    if (!orianeConnected) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      q: (climb.orianeCaptions ?? [climb.orianeQuery]).join("|"),
      hashtag: climb.orianeHashtag,
      sport,
      limit: climb.area ? "12" : "3",
    });
    if (climb.area) params.set("area", "1");
    if (climb.area && withNearby) params.set("nearby", "1");

    fetch(`/api/oriane/clips?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load clips");
        if (!cancelled) {
          setMatchedQuery(data.matchedQuery ?? null);
          setNamedElsewhere(data.namedElsewhere ?? 0);
          setPlaceName(data.place?.name ?? null);
        }
        return data.clips as OrianeClip[];
      })
      .then((items) => {
        if (!cancelled) setClips(items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load clips");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [climb.id, climb.orianeQuery, climb.orianeHashtag, sport, orianeConnected, withNearby]);

  useEffect(() => setWithNearby(false), [climb.id, sport]);

  return (
    <div className="card oriane-slot">
      <div>
        <h3>{title}</h3>
        <p className="muted">Real posts found by Oriane for {climb.name}</p>
        {matchedQuery && clips.length > 0 && !climb.orianeCaptions?.join(" | ").includes("|") &&
          matchedQuery.toLowerCase() !== (climb.orianeCaptions ?? [climb.orianeQuery]).join(" | ").toLowerCase() && (
            <p className="muted search-note">
              No posts named &ldquo;{climb.orianeQuery}&rdquo; exactly, so showing posts that mention &ldquo;{matchedQuery}&rdquo;.
            </p>
          )}
        {climb.area && !loading && (
          <div className="nearby-toggle">
            <span className="muted">
              {withNearby
                ? `Showing posts about ${climb.name}, plus other ${sport === "cycling" ? "rides" : sport === "running" ? "runs" : "hikes"} posted nearby (marked Nearby).`
                : `Only posts that are about ${climb.name}. Lists, passing mentions and other places with the same name are left out.`}
            </span>
            {placeName && (
              <button type="button" className="link-btn" onClick={() => setWithNearby((v) => !v)}>
                {withNearby
                  ? `Only ${climb.name}`
                  : `Also show other ${sport === "cycling" ? "rides" : sport === "running" ? "runs" : "hikes"} nearby`}
              </button>
            )}
          </div>
        )}
      </div>

      {!orianeConnected ? (
        <div className="empty-feed">
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
            <Video size={17} />
            Waiting for Oriane key
          </div>
          <p className="muted">
            Once your Oriane key is added, this panel queries live Instagram, TikTok, and YouTube
            clips for &ldquo;{climb.orianeQuery}&rdquo;.
          </p>
        </div>
      ) : loading ? (
        <div className="empty-feed">
          <p className="muted">Searching Oriane for real {climb.name} footage...</p>
        </div>
      ) : error ? (
        <div className="empty-feed">
          <p className="muted">{error}</p>
        </div>
      ) : clips.length === 0 ? (
        <div className="empty-feed">
          <p className="muted">
            {namedElsewhere > 0
              ? `Oriane has ${namedElsewhere} post${namedElsewhere === 1 ? "" : "s"} naming ${climb.orianeQuery}, but none about ${sport === "cycling" ? "riding" : sport === "running" ? "running" : "hiking"} it.`
              : `No public ${sport === "cycling" ? "cycling" : sport === "running" ? "running" : "hiking"} clips on Oriane mention “${climb.orianeQuery}” yet.`}{" "}
            {placeName
              ? `Try “Also show other ${sport === "cycling" ? "rides" : sport === "running" ? "runs" : "hikes"} nearby” above, or another sport.`
              : "Try a shorter name, or another sport."}
          </p>
        </div>
      ) : (
        <div className="clip-list">
          {hero && (
            <a
              key={hero.id}
              className="clip-hero"
              href={hero.sourceUrl || "#"}
              target="_blank"
              rel="noreferrer"
            >
              <img
                src={hero.thumbnailUrl}
                alt={`${climb.name} clip by ${hero.creatorName}`}
                onError={() => markBroken(hero.id)}
              />
              <span className="clip-hero-shade" aria-hidden="true" />
              <span className="play-badge" aria-hidden="true">
                <Play size={22} fill="currentColor" />
              </span>
              <div className="clip-hero-meta">
                <div className="clip-meta-top">
                  <span className="platform-tag">{formatPlatform(hero.platform)}</span>
                  <span className="clip-creator">@{hero.creatorHandle || hero.creatorName}</span>
                  <FoundByTag clip={hero} />
                </div>
                {hero.caption && (
                  <p className="clip-caption">
                    {hero.caption.slice(0, 110)}
                    {hero.caption.length > 110 ? "..." : ""}
                  </p>
                )}
                <div className="clip-meta-bottom">
                  <span className="clip-stat">
                    <Eye size={13} />
                    {formatViews(hero.viewsCount)}
                  </span>
                  {hero.publishedAt && <span>{formatDate(hero.publishedAt)}</span>}
                </div>
              </div>
            </a>
          )}
          {rows.map((clip) => (
            <a
              key={clip.id}
              className="clip-card"
              href={clip.sourceUrl || "#"}
              target="_blank"
              rel="noreferrer"
            >
              {clip.thumbnailUrl ? (
                <img
                  className="clip-thumb"
                  src={clip.thumbnailUrl}
                  alt={`${climb.name} clip by ${clip.creatorName}`}
                  loading="lazy"
                  onError={() => markBroken(clip.id)}
                />
              ) : (
                <div className="clip-thumb clip-thumb-empty">
                  <Video size={18} />
                </div>
              )}
              <div className="clip-body">
                <div className="clip-meta-top">
                  <span className="platform-tag">{formatPlatform(clip.platform)}</span>
                  <span className="clip-creator">
                    @{clip.creatorHandle || clip.creatorName}
                  </span>
                  <FoundByTag clip={clip} />
                </div>
                <p className="clip-caption">
                  {clip.caption ? clip.caption.slice(0, 95) : climb.name}
                  {clip.caption && clip.caption.length > 95 ? "..." : ""}
                </p>
                {clip.evidence && clip.foundBy !== "location" && (
                  <p className="clip-evidence">“{clip.evidence}”</p>
                )}
                <div className="clip-meta-bottom">
                  <span className="clip-stat">
                    <Eye size={13} />
                    {formatViews(clip.viewsCount)}
                  </span>
                  {clip.publishedAt && <span>{formatDate(clip.publishedAt)}</span>}
                  {clip.sourceUrl && (
                    <span className="clip-open">
                      Open <ExternalLink size={12} />
                    </span>
                  )}
                </div>
              </div>
            </a>
          ))}
          {hiddenCount > 0 && (
            <button type="button" className="show-more" onClick={() => setVisible((v) => v + 4)}>
              Show more ({hiddenCount})
            </button>
          )}
        </div>
      )}

      <YouTubeSection
        climb={climb}
        sport={sport}
        live={liveYouTube}
        youtubeConnected={youtubeConnected}
      />
    </div>
  );
}

function YouTubeSection({
  climb,
  sport,
  live,
  youtubeConnected,
}: {
  climb: VideoTarget;
  sport: Sport;
  live: boolean;
  youtubeConnected: boolean;
}) {
  const [liveVideos, setLiveVideos] = useState<YouTubeVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const curated = live ? [] : getFullClimbVideos(climb.id, sport);
  const searchText = `${climb.orianeQuery} ${YOUTUBE_SPORT_WORDS[sport]}`;

  useEffect(() => {
    setLiveVideos([]);
    if (!live || !youtubeConnected) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ q: climb.orianeQuery, sport });
    fetch(`/api/youtube/search?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load YouTube videos");
        return data.videos as YouTubeVideo[];
      })
      .then((items) => {
        if (!cancelled) setLiveVideos(items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load YouTube videos");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [live, youtubeConnected, climb.orianeQuery, sport]);

  const videos = live ? liveVideos : curated;
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchText)}`;

  if (!live && videos.length === 0) return null;

  return (
    <div className="yt-section">
      <h4 className="yt-title">
        <Play size={15} />
        Watch the full climb on YouTube
      </h4>
      {live && !youtubeConnected ? (
        <a className="yt-search-link" href={youtubeSearchUrl} target="_blank" rel="noreferrer">
          See &ldquo;{searchText}&rdquo; results on YouTube <ExternalLink size={13} />
        </a>
      ) : loading ? (
        <p className="muted">Searching YouTube for {climb.name}...</p>
      ) : error ? (
        <p className="muted">{error}</p>
      ) : videos.length === 0 ? (
        <p className="muted">No YouTube videos found for &ldquo;{searchText}&rdquo;.</p>
      ) : (
        <div className="clip-list">
          {videos.map((video) => (
            <a
              key={video.videoId}
              className="clip-card yt-card"
              href={`https://www.youtube.com/watch?v=${video.videoId}`}
              target="_blank"
              rel="noreferrer"
            >
              <img
                className="clip-thumb yt-thumb"
                src={`https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`}
                alt={video.title}
                loading="lazy"
              />
              <div className="clip-body">
                <div className="clip-meta-top">
                  <span className="platform-tag">YouTube</span>
                  <span className="clip-creator">{video.channel}</span>
                </div>
                <p className="clip-caption">{video.title}</p>
                <div className="clip-meta-bottom">
                  {video.length && (
                    <span className="clip-stat">
                      <Clock size={13} />
                      {video.length}
                    </span>
                  )}
                  {video.viewsCount != null && (
                    <span className="clip-stat">
                      <Eye size={13} />
                      {formatViews(video.viewsCount)}
                    </span>
                  )}
                  {video.publishedAt && <span>{formatDate(video.publishedAt)}</span>}
                  <span className="clip-open">
                    Watch <ExternalLink size={12} />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function SessionBar({ plan }: { plan: TrainingSessionPlan }) {
  const total = Math.max(1, plan.blocks.reduce((sum, b) => sum + b.elevationGainM, 0));
  return (
    <div className="session-bar" role="img" aria-label="Training session blocks by climbing">
      {plan.blocks.map((block, i) => (
        <div
          key={block.label}
          className={`session-seg seg-${i % 2}`}
          style={{ flexGrow: block.elevationGainM / total }}
        >
          <span>{block.title}</span>
          <span className="seg-meta">+{block.elevationGainM} m</span>
        </div>
      ))}
    </div>
  );
}

function StoryPanel({
  topMatch,
  plan,
  targetName,
}: {
  topMatch?: MatchResult;
  plan: TrainingSessionPlan;
  targetName: string;
}) {
  return (
    <div className="story-panel">
      {topMatch && (
        <div className="story-row">
          <div className="story-head">
            <span className="story-label">Closest UAE hill</span>
            <span className="story-value">
              {topMatch.hill.name} · {topMatch.score}% match
            </span>
          </div>
          <div className="match-bar">
            <span style={{ width: `${topMatch.score}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}

function PlaceDescription({ query, bare = false }: { query: string; bare?: boolean }) {
  const [info, setInfo] = useState<{ description: string | null; url?: string | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/describe?q=${encodeURIComponent(query)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setInfo(data);
      })
      .catch(() => {
        if (!cancelled) setInfo(null);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);
  if (!info?.description) return null;
  return (
    <div className={bare ? "place-desc-bare" : "card place-desc"}>
      <p className="climb-desc">{info.description}</p>
      {info.url && (
        <a className="desc-source" href={info.url} target="_blank" rel="noreferrer">
          Source: Wikipedia <ExternalLink size={12} />
        </a>
      )}
    </div>
  );
}

interface HomeLocation {
  lat: number;
  lon: number;
  label: string;
}

function LocationBar({
  home,
  onChange,
}: {
  home: HomeLocation | null;
  onChange: (home: HomeLocation | null) => void;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookUp = async (q: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't find that address");
      onChange(data);
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't find that address");
    } finally {
      setBusy(false);
    }
  };

  const useDevice = () => {
    if (!navigator.geolocation) return setError("This browser can't share its location.");
    setBusy(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: "your current location" });
        setBusy(false);
      },
      () => {
        setError("Location not shared. Type your area instead.");
        setBusy(false);
      },
      { timeout: 10000 }
    );
  };

  return (
    <div className="location-bar">
      <MapPin size={16} className="location-icon" aria-hidden="true" />
      {home ? (
        <>
          <span className="location-label">
            Training from <strong>{home.label}</strong>
          </span>
          <button type="button" className="location-link" onClick={() => onChange(null)}>
            Change
          </button>
        </>
      ) : (
        <form
          className="location-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) lookUp(draft.trim());
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Where do you live? e.g. Dubai Marina"
            aria-label="Your home address or area"
          />
          <button type="submit" className="location-btn" disabled={busy || !draft.trim()}>
            Set
          </button>
          <button type="button" className="location-btn ghost" onClick={useDevice} disabled={busy}>
            <LocateFixed size={14} /> Use my location
          </button>
        </form>
      )}
      {error && <span className="location-error">{error}</span>}
    </div>
  );
}

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// "Add to Home Screen": one tap where the browser allows it, otherwise the steps to do it by hand
function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [help, setHelp] = useState(false);
  const [installed, setInstalled] = useState(
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const phone = ios || /android|mobile/i.test(navigator.userAgent);
  const safariDesktop = !phone && /safari/i.test(navigator.userAgent) && !/chrome|chromium|edg/i.test(navigator.userAgent);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  const onClick = async () => {
    if (prompt) {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") setInstalled(true);
      setPrompt(null);
    } else setHelp((v) => !v);
  };

  return (
    <div className="install">
      <button type="button" className="install-btn" onClick={onClick}>
        <Smartphone size={15} /> Add to Home Screen
      </button>
      {help && (
        <div className="install-help" role="dialog" aria-label="How to add to your home screen">
          {ios ? (
            <ol>
              <li>
                Tap the <strong>Share</strong> button (square with an arrow) in Safari.
              </li>
              <li>
                Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
              </li>
            </ol>
          ) : !phone ? (
            <ol>
              <li>
                Open this link on your phone and tap this button there.
              </li>
              <li>
                {safariDesktop ? (
                  <>
                    On this Mac, Safari: <strong>File → Add to Dock</strong>.
                  </>
                ) : (
                  <>
                    On this computer, Chrome or Edge: the <strong>install</strong> icon at the right of the address bar.
                  </>
                )}
              </li>
            </ol>
          ) : (
            <ol>
              <li>
                Tap the browser menu (<strong>⋮</strong>).
              </li>
              <li>
                Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </li>
            </ol>
          )}
          <p>It then opens full-screen from its own icon, like any other app.</p>
          <button type="button" className="link-btn" onClick={() => setHelp(false)}>
            Close
          </button>
        </div>
      )}
    </div>
  );
}

const FOUND_BY_LABEL: Partial<Record<NonNullable<OrianeClip["foundBy"]>, string>> = {
  nearby: "Nearby",
  spoken: "Said in video",
  onscreen: "On screen",
  location: "Location tag",
};

function FoundByTag({ clip }: { clip: OrianeClip }) {
  const label = clip.foundBy && FOUND_BY_LABEL[clip.foundBy];
  if (!label) return null;
  const title =
    clip.foundBy === "location" ? `Tagged at ${clip.evidence}` : clip.evidence ? `“${clip.evidence}”` : undefined;
  return (
    <span className="nearby-tag" title={title}>
      {label}
    </span>
  );
}

function scrollToId(id: string) {
  requestAnimationFrame(() =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
  );
}

function RouteSearch({
  sport,
  orianeConnected,
  youtubeConnected,
  quickPicks,
  query,
  onSearch,
}: {
  sport: Sport;
  orianeConnected: boolean;
  youtubeConnected: boolean;
  quickPicks?: ReactNode;
  query: string;
  onSearch: (q: string) => void;
}) {
  const [draft, setDraft] = useState(query);
  useEffect(() => {
    if (!query) setDraft("");
  }, [query]);
  const sportLabel = SPORTS.find((s) => s.id === sport)?.label.toLowerCase() ?? sport;

  return (
    <section className="hero-search">
      <h2 className="hero-title">Find any {sportLabel} climb</h2>
      <form
        className="route-search"
        onSubmit={(e) => {
          e.preventDefault();
          onSearch(draft.trim());
          scrollToId("target");
        }}
      >
        <Search size={18} className="route-search-icon" aria-hidden="true" />
        <input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Search any climb or trail, e.g. Col du Galibier"
          aria-label="Search for a climb or trail"
        />
        {query && (
          <button
            type="button"
            className="route-search-clear"
            aria-label="Clear search"
            onClick={() => {
              setDraft("");
              onSearch("");
            }}
          >
            <X size={16} />
          </button>
        )}
        <button type="submit" className="route-search-btn" disabled={!draft.trim()}>
          Find videos
        </button>
      </form>
      {quickPicks}
    </section>
  );
}

interface WatchTip {
  text: string;
  about: string;
  clip: OrianeClip;
}

function WatchOut({ route, place, sport, others }: { route: string; place: string; sport: Sport; others: string }) {
  const [tips, setTips] = useState<WatchTip[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    setTips(null);
    setError("");
    fetch(`/api/oriane/tips?${new URLSearchParams({ route, place, sport, others })}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Could not reach Oriane.");
        setTips(data.tips);
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not reach Oriane."));
    return () => {
      cancelled = true;
    };
  }, [route, place, sport, others]);
  if (error) return <p className="search-note">{error}</p>;
  if (!tips) return <p className="search-note">Reading what people say about {route || place} on Oriane…</p>;
  if (!tips.length)
    return (
      <p className="search-note">
        No Oriane posts about {route || place} mention starts, signs, getting lost, closures or similar problems yet.
      </p>
    );
  return (
    <div className="watch-out">
      <p className="search-note">
        Quoted word for word from real posts found by Oriane. These are people's own experiences, not checked by us.
      </p>
      <ul>
        {tips.map((t, i) => (
          <li key={i}>
            <q>{t.text}</q>
            <a href={t.clip.sourceUrl} target="_blank" rel="noreferrer">
              {formatPlatform(t.clip.platform)} · @{t.clip.creatorHandle} ·{" "}
              {formatDate(t.clip.publishedAt)} · {formatViews(t.clip.viewsCount)} · about {t.about}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface RouteOption {
  distanceKm: number;
  elevationGainM: number;
  avgGradePct: number;
  maxGradePct: number;
  summitM: number;
  start: [number, number];
  profileMeters: number[];
  via: string;
  startName?: string;
  routeName?: string;
  clipCount?: number;
}

export function App() {
  const [sport, setSport] = useState<Sport>("cycling");
  const [health, setHealth] = useState<HealthResponse | null>(null);

  const availableTargets = useMemo(
    () => TARGET_CLIMBS.filter((c) => c.sports.includes(sport)),
    [sport]
  );

  const [targetId, setTargetId] = useState<string>(TARGET_CLIMBS[0].id);
  const [query, setQuery] = useState("");
  const [travelMode, setTravelMode] = useState<TravelMode>("continuous");
  const searchTarget: VideoTarget | null = query
    ? {
        id: `search-${query.toLowerCase()}`,
        name: query,
        orianeQuery: query,
        orianeHashtag: query.toLowerCase().replace(/[^a-z0-9]/g, ""),
        orianeCaptions: [query],
        area: true,
      }
    : null;

  const [routeOptions, setRouteOptions] = useState<RouteOption[]>([]);
  const [routePick, setRoutePick] = useState(0);
  const [targetTab, setTargetTab] = useState<"profile" | "watch">("profile");
  const [profilePlace, setProfilePlace] = useState({ name: "", country: "" });
  const [profileState, setProfileState] = useState<"idle" | "loading" | string>("idle");
  const chosenRoute = routeOptions[routePick] ?? routeOptions[0];
  const profileVia = chosenRoute?.via ?? "";
  const searchProfile = useMemo<ClimbProfile | null>(
    () =>
      chosenRoute && query
        ? {
            id: `search-${query.toLowerCase()}-${sport}-${routePick}`,
            name: query,
            location: profilePlace.name,
            country: profilePlace.country,
            sports: [sport],
            distanceKm: chosenRoute.distanceKm,
            elevationGainM: chosenRoute.elevationGainM,
            avgGradePct: chosenRoute.avgGradePct,
            maxGradePct: chosenRoute.maxGradePct,
            surface: "Approximate profile",
            orianeQuery: query,
            orianeHashtag: query.toLowerCase().replace(/[^a-z0-9]/g, ""),
            summitM: chosenRoute.summitM,
            start: chosenRoute.start,
            profileMeters: chosenRoute.profileMeters,
          }
        : null,
    [chosenRoute, query, sport, routePick, profilePlace]
  );
  useEffect(() => {
    setRouteOptions([]);
    setRoutePick(0);
    if (!query) {
      setProfileState("idle");
      return;
    }
    let cancelled = false;
    setProfileState("loading");
    fetch(`/api/profile?${new URLSearchParams({ q: query, sport })}`)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error || "Could not measure this climb.");
        setProfilePlace({ name: data.name, country: data.country });
        setRouteOptions(data.options?.length ? data.options : [data]);
        setProfileState("idle");
      })
      .catch((err) => {
        if (!cancelled) setProfileState(err instanceof Error ? err.message : "Could not measure this climb.");
      });
    return () => {
      cancelled = true;
    };
  }, [query, sport]);

  const target = useMemo(() => {
    return (
      searchProfile ??
      availableTargets.find((c) => c.id === targetId) ??
      availableTargets[0] ??
      TARGET_CLIMBS[0]
    );
  }, [availableTargets, targetId, searchProfile]);

  const [home, setHome] = useState<HomeLocation | null>(() => {
    try {
      return JSON.parse(localStorage.getItem("ahlm-home") || "null");
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (home) localStorage.setItem("ahlm-home", JSON.stringify(home));
    else localStorage.removeItem("ahlm-home");
  }, [home]);
  const homeLatLon: [number, number] | null = home ? [home.lat, home.lon] : null;

  const localMatches = useMemo(
    () => matchLocalHills(target, sport, homeLatLon),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [target, sport, home]
  );
  const [selectedLocalId, setSelectedLocalId] = useState<string>(localMatches[0]?.hill.id ?? "");

  const selectedLocal = useMemo(() => {
    return (
      localMatches.find((m) => m.hill.id === selectedLocalId)?.hill ??
      localMatches[0]?.hill ??
      null
    );
  }, [localMatches, selectedLocalId]);

  const sessionOptions = useMemo(
    () => buildSessionOptions(target, sport, homeLatLon, travelMode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [target, sport, home, travelMode]
  );
  const [optionIdx, setOptionIdx] = useState(0);
  useEffect(() => setOptionIdx(0), [target.id, sport, home]);
  const sessionPlan = sessionOptions[Math.min(optionIdx, sessionOptions.length - 1)];

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: HealthResponse) => setHealth(data))
      .catch(() => setHealth({ ok: false, orianeConnected: false }));
  }, []);

  const orianeConnected = Boolean(health?.orianeConnected);
  const youtubeConnected = Boolean(health?.youtubeConnected);

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Mountain size={20} />
          </div>
          <div>
            <h1>A Hill Like Mine</h1>
            <p>See the climb you are preparing for, then train on local hills that match it</p>
          </div>
        </div>

        <div className="topbar-actions">
        <InstallButton />
        <nav className="sport-switch" aria-label="Sport mode">
          {SPORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sport-btn ${sport === item.id ? "active" : ""}`}
              onClick={() => setSport(item.id)}
            >
              {item.id === "cycling" && <Bike size={15} />}
              {item.id === "running" && <Footprints size={15} />}
              {item.id === "hiking" && <Mountain size={15} />}
              {item.label}
            </button>
          ))}
        </nav>
        </div>
      </header>

      <RouteSearch
        sport={sport}
        orianeConnected={orianeConnected}
        youtubeConnected={youtubeConnected}
        query={query}
        onSearch={setQuery}
        quickPicks={
          <div className="climb-pills">
            <span className="climb-pills-label">Featured</span>
            {availableTargets.map((climb) => (
              <button
                key={climb.id}
                type="button"
                className={`climb-pill ${!searchTarget && climb.id === target.id ? "active" : ""}`}
                onClick={() => {
                  setQuery("");
                  setTargetId(climb.id);
                  scrollToId("target");
                }}
              >
                {climb.name}
              </button>
            ))}
          </div>
        }
      />

      <LocationBar home={home} onChange={setHome} />

      <section className="section scroll-target" id="target">
        {searchTarget ? (
          <div className="grid-2">
            <div className="card target-card">
              <div className="section-kicker">Your target climb</div>
              <h3 className="climb-title">{searchTarget.name}</h3>
              <PlaceDescription key={query} query={query} bare />
              {searchProfile ? (
                <>
                  {routeOptions.length > 1 && (
                    <div className="route-options" role="group" aria-label="Ways up">
                      {routeOptions.map((o, i) => (
                        <button
                          key={i}
                          type="button"
                          className={`route-option ${i === routePick ? "active" : ""}`}
                          onClick={() => setRoutePick(i)}
                        >
                          <strong>{o.routeName ?? (o.startName ? `From ${o.startName}` : `Route ${i + 1}`)}</strong>
                          <span>
                            {o.distanceKm} km · +{o.elevationGainM.toLocaleString("en-GB")} m · {o.avgGradePct}%
                          </span>
                          {o.clipCount != null && (
                            <span>
                              {o.clipCount} Oriane {o.clipCount === 1 ? "clip" : "clips"}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="target-tabs" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={targetTab === "profile"}
                      className={targetTab === "profile" ? "active" : ""}
                      onClick={() => setTargetTab("profile")}
                    >
                      Hill profile
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={targetTab === "watch"}
                      className={targetTab === "watch" ? "active" : ""}
                      onClick={() => setTargetTab("watch")}
                    >
                      Watch out for
                    </button>
                  </div>
                  {targetTab === "watch" ? (
                    <WatchOut
                      route={chosenRoute?.routeName ?? ""}
                      place={query}
                      sport={sport}
                      others={routeOptions.map((o) => o.routeName ?? "").filter(Boolean).join("|")}
                    />
                  ) : (
                    <>
                      <p className="stat-line">
                        {target.distanceKm} km · +{target.elevationGainM.toLocaleString("en-GB")} m ·{" "}
                        {target.avgGradePct}% avg · {target.maxGradePct}% max
                      </p>
                      <ElevationChart primary={target} comparison={selectedLocal} />
                      <p className="search-note">
                        Approximate profile, worked out automatically: the app found {target.location} (
                        {target.country}) on OpenStreetMap and followed {profileVia}. Heights come from satellite data (SRTM, 30 m). The real start may differ.
                      </p>
                    </>
                  )}
                  <StoryPanel topMatch={localMatches[0]} plan={sessionPlan} targetName={target.name} />
                </>
              ) : profileState === "loading" ? (
                <p className="search-note">Measuring the hill profile from map routes and satellite heights…</p>
              ) : profileState !== "idle" ? (
                <p className="search-note">No profile yet: {profileState} Try adding the region or country.</p>
              ) : null}
            </div>
            <ClipFeedPanel
              key={`${searchTarget.id}-${sport}`}
              title="Real footage"
              climb={searchTarget}
              sport={sport}
              orianeConnected={orianeConnected}
              youtubeConnected={youtubeConnected}
            />
          </div>
        ) : (
        <div className="grid-2">
          <div className="card target-card">
            <div className="section-kicker">Your target climb</div>
            <h3 className="climb-title">{target.name}</h3>
            <p className="muted">
              {target.location}, {target.country} · {target.surface}
            </p>
            {target.description && <p className="climb-desc">{target.description}</p>}
            <p className="stat-line">
              {target.distanceKm} km · +{target.elevationGainM.toLocaleString("en-GB")} m ·{" "}
              {target.avgGradePct}% avg · {target.maxGradePct}% max
            </p>

            <ElevationChart primary={target} comparison={selectedLocal} />

            <StoryPanel
              topMatch={localMatches[0]}
              plan={sessionPlan}
              targetName={target.name}
            />
          </div>

          <ClipFeedPanel
            title="Real footage"
            climb={target}
            sport={sport}
            orianeConnected={orianeConnected}
          />
        </div>
      )}
      </section>

      {(!searchTarget || searchProfile) && (
        <>
      <section className="section" id="session">
        <div className="section-header">
          <div>
            <div className="section-kicker">Your UAE training session</div>
            <h2 className="section-title">Train for {target.name} near home</h2>
          </div>
          <span className="muted">
            {sessionPlan.coveragePct}% of the climbing · +{sessionPlan.totalElevationM.toLocaleString("en-GB")} m over{" "}
            {sessionPlan.totalDistanceKm} km
          </span>
        </div>

        <div className="card">
          {target.summitM && target.summitM > 2000 && (
            <p className="muted">
              {target.name} tops out at {target.summitM.toLocaleString("en-GB")} m. UAE climbs top
              out below 2,000 m, so these sessions train the climbing, not the thin air.
            </p>
          )}

          <div className="mode-toggle" role="radiogroup" aria-label="Travel between climbs">
            {(
              [
                ["continuous", "One continuous route"],
                ["drive", "Driving between climbs is OK"],
              ] as [TravelMode, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={travelMode === id}
                className={`mode-btn${travelMode === id ? " active" : ""}`}
                onClick={() => {
                  setTravelMode(id);
                  setOptionIdx(0);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {sessionOptions.length > 1 && (
            <div className="option-chips" role="tablist" aria-label="Session options">
              {sessionOptions.map((opt, i) => (
                <button
                  key={opt.blocks.map((b) => b.title).join("|")}
                  type="button"
                  role="tab"
                  aria-selected={i === optionIdx}
                  className={`option-chip${i === optionIdx ? " active" : ""}`}
                  onClick={() => setOptionIdx(i)}
                >
                  <span className="option-name">
                    {[...new Set(opt.blocks.map((b) => b.hill.name))].join(" + ")}
                  </span>
                  <span className="option-meta">
                    {opt.blocks[0].hill.location.split(" · ")[0]} · +{opt.totalElevationM} m
                  </span>
                </button>
              ))}
            </div>
          )}
          <SessionBar plan={sessionPlan} />
          <SessionRoute plan={sessionPlan} sport={sport} />
        </div>
      </section>
      <section className="section">
        <div className="section-header">
          <div>
            <div className="section-kicker">Local lookalikes · UAE</div>
            <h2 className="section-title">Compare real hills near home</h2>
          </div>
          <span className="muted">Tap a hill to compare its shape and see its clips</span>
        </div>

        <div className="grid-2">
          <div className="local-stack">
            {localMatches.map(({ hill, score, summary, fromHomeKm }) => (
              <button
                key={hill.id}
                type="button"
                className={`local-card ${selectedLocal?.id === hill.id ? "selected" : ""}`}
                onClick={() => setSelectedLocalId(hill.id)}
              >
                <div className="local-card-top">
                  <div>
                    <h3>{hill.name}</h3>
                    <p className="muted">
                      {hill.location} · {hill.surface}
                    </p>
                    {fromHomeKm !== undefined && (
                      <p className="from-home">
                        <MapPin size={13} /> {fromHomeKm} km from you
                      </p>
                    )}
                  </div>
                  <span className="match-badge">{score}% match</span>
                </div>
                <div className="muted">
                  {hill.distanceKm} km · +{hill.elevationGainM} m · {hill.avgGradePct}% avg (max{" "}
                  {hill.maxGradePct}%) · {summary}
                </div>
              </button>
            ))}
          </div>

          {selectedLocal && (
            <ClipFeedPanel
              title="Real local training clips"
              climb={selectedLocal}
              sport={sport}
              orianeConnected={orianeConnected}
            />
          )}
        </div>
      </section>

        </>
      )}

      <footer className="footer">
        <span>A Hill Like Mine · Gather the Feeds Dubai 2026</span>
        <a
          href="https://app.devin.ai/sessions/dee02bc31af14aad99d22d9c02186bac"
          target="_blank"
          rel="noreferrer"
        >
          Request changes in Devin
        </a>
      </footer>
    </div>
  );
}
