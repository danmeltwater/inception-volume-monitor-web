# inception-volume-monitor-web

React dashboard for the [Inception Volume Monitor](../inception-volume-monitor) backend.

## Stack

Vite 5 · React 18 · TypeScript · TanStack Query v5 · React Router v6 · Recharts · Tailwind 3 · Zod · date-fns.

## Prerequisites

- Node 18+
- Backend running: Spring Boot API on `http://localhost:18080`, management on `http://localhost:18082`, Postgres on `localhost:55432`. See sibling repo `inception-volume-monitor` (run `./scripts/run-with-key.sh <MELTWATER_KEY>` to bring it up).

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

## Dev proxy

`vite.config.ts` proxies the dev server to the backend so the SPA can call relative URLs:

- `/api/*`      → `http://localhost:18080`
- `/actuator/*` → `http://localhost:18082`

If your ports differ, edit `vite.config.ts`.

## Scripts

- `npm run dev`     — Vite dev server with HMR.
- `npm run lint`    — `tsc --noEmit` type check.
- `npm run build`   — Type check + production build.
- `npm run preview` — Serve the built bundle.

## Docker

Production-style image (multi-stage build → nginx) that also proxies `/api` and `/actuator` to the backend running on the host.

```bash
# Build + run
docker compose up -d --build
# → http://localhost:5173

# Logs / stop
docker compose logs -f web
docker compose down
```

Or with the raw CLI:

```bash
docker build -t inception-volume-monitor-web:dev .
docker run -d --name ivm-web \
  --add-host=host.docker.internal:host-gateway \
  -p 5173:80 inception-volume-monitor-web:dev
```

The container talks to the backend via `host.docker.internal:18080` / `:18082`. On Docker Desktop (macOS/Windows) this works out of the box; on Linux the `--add-host` / `extra_hosts` entry maps it to the host gateway. If the backend runs elsewhere, edit `nginx.conf` and rebuild.

## Layout

```
src/
  api/        client, Zod schemas, TanStack Query hooks
  components/ HealthBadge, DeltaKpiCard, VolumeChart, TopDropsTable,
              ProviderFilterBar, RangePicker, BackfillDialog
  lib/        time + number formatting helpers
  pages/      DashboardPage, ProviderPage, TopDropsPage, CronPage, AdminPage
  App.tsx     router + nav shell
```

## Pages

| Route                     | Page              | Purpose                                                                |
|---------------------------|-------------------|------------------------------------------------------------------------|
| `/`                       | `DashboardPage`   | Volume chart + KPIs + Top Drops table. Range selector includes `90d`.  |
| `/providers/:provider`    | `ProviderPage`    | Per-provider drill-down; manage sources & media types.                 |
| `/top-drops`              | `TopDropsPage`    | Full Top-Drops table. Renders `—` for null `dropPct` (brand-new tuples) and sorts nulls last. |
| `/cron`                   | `CronPage`        | Backfill-cursor status. Calls `GET /api/v1/backfill/cursors`, surfaces `hoursBehind` per tuple. |
| `/admin`                  | `AdminPage`       | Set / clear the Meltwater API key via `PUT/DELETE /api/v1/admin/meltwater-key`. |

> **Note:** `/admin` calls an **unauthenticated** backend endpoint. Do not
> expose the backend on a public network without an auth proxy in front of it.
> See [backend ADR 0004](../inception-volume-monitor/docs/adr/0004-drop-admin-token-gate.md).

## Backend endpoints used

- `GET  /api/v1/volumes`
- `GET  /api/v1/volumes/delta`
- `GET  /api/v1/volumes/top-drops`  *(handles null `dropPct`)*
- `GET  /api/v1/providers` / `POST` / `PUT /{name}` / `DELETE /{name}`
- `POST /api/v1/providers/validate`
- `POST /api/v1/backfill`
- `GET  /api/v1/backfill/jobs` · `/api/v1/backfill/jobs/{id}`
- `GET  /api/v1/backfill/cursors`  *(Cron page)*
- `GET  /api/v1/admin/meltwater-key` · `PUT` · `DELETE`  *(Admin page)*
- `GET  /actuator/health`
- `GET  /actuator/prometheus`
