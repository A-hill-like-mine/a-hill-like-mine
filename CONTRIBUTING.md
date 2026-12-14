# Contributing to A Hill Like Mine

## Branching and release flow

- **`main`** is the release branch. Changes land in `main` only through a pull request with at least one approving review and passing CI.
- **`dev`** is the integration branch. All day-to-day work starts here.
- **Feature branches** are created off `dev` (for example `feat/climb-filter` or `fix/chart-axis`).

Workflow:

1. Pull the latest `dev` and create a feature branch:
   ```bash
   git checkout dev
   git pull origin dev
   git checkout -b feat/short-description
   ```
2. Make your changes and verify locally:
   ```bash
   npm ci
   npx tsc --noEmit
   npm test
   npm run build
   ```
3. Push your branch and open a pull request into **`dev`**.
4. When `dev` is ready to release, open a pull request from **`dev` → `main`**.

## Local setup

Requires Node 18+.

```bash
npm install
npm run build
ORIANE_API_KEY=your-key npm start   # http://localhost:3100
```

For frontend development, run `npm run dev` (Vite) alongside `npm start`.

## Secrets and API credits

- Never commit `ORIANE_API_KEY`, `YOUTUBE_API_KEY`, or any `.env` files.
- Keep `server/.cache/` out of git (it is git-ignored).
- Avoid running live Oriane searches unless needed, as API credits are limited. Use `NO_WARMUP=1` when starting the server locally if you don't need startup cache warm-up.
