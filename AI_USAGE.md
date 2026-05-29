# AI Usage Report — `inception-volume-monitor-web`

Companion to the backend report at
`../inception-volume-monitor/AI_USAGE.md`. Same tooling, same posture, scoped
to the React frontend.

## Tooling

- **GitHub Copilot CLI** (Claude, Anthropic) — local plan-mode + autopilot.
- No other LLM service had access to this code.
- No production credentials, user data, or session tokens were sent to the
  model.

## How AI is used

- Drafting React components, TanStack Query hooks, Zod schemas.
- Adding routes and updating the nav shell.
- Writing Vitest cases alongside new components.
- Investigating dev-server proxy / Vite config issues.

## How AI is *not* used

- No automated commits or deploys.
- The model never sees a real Meltwater API key — the Admin page sends it
  directly to the backend's `PUT /api/v1/admin/meltwater-key`.

## Verification posture

- `npm test -- --run` (Vitest) on every change touching `src/`.
- `npm run lint` (`tsc --noEmit`) on every change.
- Manual smoke: `npm run dev`, open <http://localhost:5173>, walk every
  affected page.

## Feature log

### 1. Top-Drops null handling

- **Prompt summary:** render `—` for tuples with `dropPct = null` and sort
  nulls to the bottom of the table.
- **AI scope:** `TopDropsTable.tsx` cell renderer + comparator; matching
  Vitest case covering both rendering and ordering.
- **Human review:** verified the comparator is a two-key sort (`dropPct DESC`
  then nulls last) and that React Table memoisation is preserved.
- **Tests:** new Vitest case in `TopDropsTable.test.tsx`.
- **Caveats:** none. Backend ADR 0002 covers the contract.

### 2. 90-day dashboard range

- **Prompt summary:** add a 90d option to the range picker, plumbed through
  to all backend calls.
- **AI scope:** `RangePicker` constants + `useVolumeQuery` / `useTopDrops`
  hook params + URL state.
- **Human review:** confirmed every query that takes `window` accepts `90d`.
- **Tests:** Vitest case for `RangePicker` covering the new option.
- **Caveats:** larger windows can hit `volume_hourly` hard — backend already
  uses `date_trunc` aggregation so impact is bounded.

### 3. Cron-status page

- **Prompt summary:** new page showing per-tuple cursor state and how many
  hours behind each one is.
- **AI scope:** new `CronPage.tsx`, route in `App.tsx`, `useCursors` hook
  with Zod schema for `/api/v1/backfill/cursors` response, nav-link.
- **Human review:** verified the page polls every 30s and clears state on
  unmount.
- **Tests:** Vitest case covering empty + populated states.
- **Caveats:** none.

### 4. Admin API-key page

- **Prompt summary:** UI to paste / clear the Meltwater API key.
- **AI scope:** new `AdminPage.tsx`, route, hooks for `GET`/`PUT`/`DELETE`
  `/api/v1/admin/meltwater-key`, masked preview rendering, banner explaining
  the unauthenticated nature.
- **Human review:** confirmed the input never logs the key value; confirmed
  the banner copy matches the backend caveat in ADR 0004 / 0005.
- **Tests:** Vitest case for the page state machine (`configured: false →
  save → configured: true`).
- **Caveats:** the page calls an unauthenticated backend endpoint. The banner
  spells this out and the README documents the requirement to network-protect
  the backend in production.

### 5. Removal of admin-token header plumbing

- **Prompt summary:** drop `X-Admin-Token` from every API call.
- **AI scope:** removed the header from `src/api/client.ts` and all hooks;
  removed the admin-token input from the Admin page; deleted matching tests.
- **Human review:** `grep -R "X-Admin-Token\|admin.token\|INCEPTION_ADMIN_TOKEN" src/`
  → no hits.
- **Tests:** existing tests pass without the header.
- **Caveats:** see backend [ADR 0004](../inception-volume-monitor/docs/adr/0004-drop-admin-token-gate.md).

## Reproducibility

```bash
npm install
npm run lint
npm test -- --run
npm run dev   # http://localhost:5173 (backend on :18080)
```
