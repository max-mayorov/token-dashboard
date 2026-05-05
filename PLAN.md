# AI Token Dashboard — Plan

## Goal
A single-page web app that shows monthly and weekly AI token usage across multiple providers. The app stores per-provider credentials in `localStorage`, calls each provider's API directly from the browser, and renders the results in a dashboard.

## Stack
- **Runtime / package manager:** Bun
- **Framework:** TanStack Start (Vite + React + TanStack Router) with TanStack Query for data fetching
- **Language:** TypeScript
- **Charts:** Recharts (lightweight, plays well with React)
- **Styling:** Plain CSS modules / a single global stylesheet — no design framework needed for v1

## Providers (v1)
Each provider gets a small adapter that converts its native usage/billing endpoint into a common shape:

```ts
type UsageDatum = { date: string; tokensIn: number; tokensOut: number; costUsd: number };
type ProviderUsage = { provider: string; range: 'week' | 'month'; data: UsageDatum[]; totals: { tokens: number; costUsd: number } };
```

| Provider  | Endpoint we hit                                                | Auth                  | Notes |
|-----------|----------------------------------------------------------------|-----------------------|-------|
| Anthropic (Claude) | `GET https://api.anthropic.com/v1/organizations/usage_report/messages` | `x-api-key` admin key | Returns per-day token counts |
| OpenAI    | `GET https://api.openai.com/v1/organization/usage/completions`  | `Authorization: Bearer sk-…` admin key | Token counts; cost via `/usage/costs` |
| Cursor    | `GET https://api.cursor.com/teams/daily-usage-data` (best-effort) | API key from cursor.com | Endpoint is undocumented; degrade gracefully |
| GitHub Copilot | `GET https://api.github.com/user/copilot/billing` (org) or `/user` | PAT with `manage_billing:copilot` | Copilot exposes seat/usage, not raw tokens — show requests/seats |

> Several of these endpoints don't allow CORS from a browser. The adapter layer attempts the fetch and, on `TypeError`/`net::ERR_FAILED`, surfaces a clear "CORS blocked — needs proxy" warning in the UI rather than silently failing.

### Optional local proxy
A tiny Bun HTTP server lives in `proxy/server.ts`. It accepts `GET|POST /forward?url=<target>` and forwards the request to a fixed allowlist of vendor hosts (`api.anthropic.com`, `api.openai.com`, `api.cursor.com`, `api.github.com`), preserving auth headers and adding permissive CORS headers on the response. To use it:

1. `bun run proxy` (defaults to `:8787`)
2. Set `VITE_PROXY_URL=http://localhost:8787` in `.env` and restart `bun run dev`
3. The dashboard's `proxiedFetch` helper auto-routes every provider call through the proxy. A "via local proxy" pill appears on the dashboard.

Without the env var the app behaves exactly as before (direct browser → vendor calls).

## Deployment (Cloudflare Pages)
- `.github/workflows/deploy.yml` runs on push to `main` (and the active feature branch). It installs Bun, type-checks, builds with `VITE_PROXY_URL=/`, and uses `cloudflare/wrangler-action` to publish `dist/` to the Pages project `token-dashboard`.
- `functions/forward.ts` is a Pages Function that mirrors `proxy/server.ts`, so the deployed site can proxy provider calls same-origin without running a separate server.
- `public/_redirects` adds the SPA catch-all so deep links into TanStack Router work after refresh.
- Required GitHub secrets: `CLOUDFLARE_API_TOKEN` (Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID`.
- The Pages project name (`token-dashboard`) must exist in the Cloudflare dashboard before the first deploy, or be created on the fly via Wrangler — the workflow assumes it exists.

## Auth storage
- Each provider has a record `{ providerId, apiKey, orgId?, label?, addedAt }`.
- Persisted to `localStorage` under key `tokenDashboard.credentials.v1`.
- A small `useCredentials()` hook wraps get/set with `useSyncExternalStore` so all components react to changes.
- No keys are ever sent anywhere except the provider's API; we make this explicit in the UI.

## Routes (TanStack Router)
- `/` — Dashboard. Shows totals + charts per connected provider.
- `/connections` — Manage API keys (add / remove / rename / test).

## Data flow
1. User opens `/connections`, adds an API key for a provider.
2. Key is saved to localStorage.
3. Dashboard route uses TanStack Query to fan out one query per connected provider; each query calls its adapter.
4. Adapters return `ProviderUsage` in the common shape; charts render it.
5. The user can switch the global range toggle between **Week** and **Month**; this re-runs the queries.

## Files to create
```
PLAN.md                 ← this file
AGENTS.md               ← agent guide for future automated work
.agent/memory.md        ← short, durable notes for agents
package.json
bun.lockb               ← generated
tsconfig.json
vite.config.ts
app.config.ts
index.html
src/
  main.tsx
  router.tsx
  routes/
    __root.tsx
    index.tsx           ← dashboard
    connections.tsx     ← key management
  providers/
    types.ts
    registry.ts
    anthropic.ts
    openai.ts
    cursor.ts
    copilot.ts
  lib/
    credentials.ts      ← localStorage hook
    range.ts            ← week/month helpers
    format.ts
  components/
    ProviderCard.tsx
    UsageChart.tsx
    RangeToggle.tsx
    ConnectionForm.tsx
  styles.css
```

## Implementation order
1. PLAN.md, AGENTS.md, `.agent/memory.md` (this step).
2. `package.json`, tsconfig, vite config, root HTML/entry.
3. `lib/credentials.ts` + types.
4. Provider adapters (start with Anthropic + OpenAI since their usage APIs are documented; Cursor + Copilot are best-effort).
5. Routes: connections page (add/remove keys), dashboard (charts).
6. Polish: range toggle, empty state, CORS error banner.
7. Commit + push to `claude/ai-token-dashboard-o0AEd`.

## Out of scope (v1)
- Server-side proxy for CORS-blocked providers (documented as follow-up).
- Historical persistence — every load re-fetches from the provider.
- Multi-account per provider beyond one key per provider.
- Auth other than API keys (no OAuth flows).
