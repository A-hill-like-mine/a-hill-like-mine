# A Hill Like Mine

**International adventures, prepared locally.**

A visual-first climb and hike prep app built for the Gather the Feeds hackathon (Dubai, 2026). Pick a sport (cycling, trail running or hiking), search for any climb in the world, and the app:

- measures the climb's elevation profile from OpenStreetMap routes and satellite heights, with up to 3 route options
- shows real social footage of the climb from [Oriane](https://oriane.xyz), filtered to posts that are really about that climb and sport
- quotes "Watch out for" tips word for word from real posts about the selected route
- ranks measured UAE hills by how closely their shape matches the target climb
- builds a gradient-matched training session on UAE hills, with a map and step-by-step directions
- installs as a home-screen app (PWA) on iPhone, Android and desktop

## Run it

Requires Node 18+.

```bash
npm install
npm run build
ORIANE_API_KEY=your-key npm start   # serves the app on http://localhost:3100
```

For frontend development, run `npm run dev` (Vite) alongside `npm start`.

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `ORIANE_API_KEY` | yes | Oriane social search API key |
| `YOUTUBE_API_KEY` | no | Enables YouTube results for typed searches |
| `PORT` | no | Server port (default 3100) |
| `NO_WARMUP` | no | Set to `1` to skip pre-loading popular climbs at startup |
| `ORIANE_DEEP_SEARCH` | no | Set to `1` to also search transcripts, on-screen text and location tags (uses Oriane's full projection, about 48 credits per post) |

Never commit API keys. Search results and measured profiles are cached for 7 days in `server/.cache/` (git-ignored).

## Stack

React + TypeScript (Vite), Express, Leaflet with OpenStreetMap tiles, Nominatim geocoding, OSRM routing via routing.openstreetmap.de, OpenTopoData elevation (EU-DEM 25 m, SRTM 30 m), Wikipedia summaries, Oriane content search.
