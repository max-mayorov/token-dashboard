# Agent Memory

Durable notes that survive between sessions. Append to this file whenever you learn something a future agent will need.

## Architecture invariants
- Pure browser app, no server. If a provider blocks CORS, surface a clear warning in the UI rather than silently failing.
- One adapter per provider in `src/providers/<id>.ts`, all returning `ProviderUsage` from `src/providers/types.ts`.
- Credentials live in `localStorage` under `tokenDashboard.credentials.v1`. Bump the suffix if the schema changes.

## Provider notes (as of project bootstrap)
- **Anthropic**: usage endpoint is `/v1/organizations/usage_report/messages` and requires an admin (organization) API key, not a regular `sk-ant-…` key. CORS may or may not be open — handle failure gracefully.
- **OpenAI**: usage moved to `/v1/organization/usage/{completions|costs}` and also needs an admin key (`sk-admin-…`). The legacy `/v1/usage` endpoint is deprecated.
- **Cursor**: no public, stable usage API. We currently try `https://api.cursor.com/teams/daily-usage-data`; if Cursor changes this, update `src/providers/cursor.ts`.
- **GitHub Copilot**: no per-token metric exposed. We render seat / request counts from `/user/copilot/billing` (or org variant). Keep expectations modest in the UI copy.

## Known limitations
- Without a proxy, provider responses depend on each vendor's CORS policy. Document any newly-discovered CORS blocks here so we don't re-investigate.

## Proxy
- `proxy/server.ts` is a tiny Bun HTTP server (~80 lines) that forwards `/forward?url=<target>` to a fixed host allowlist and tacks on permissive CORS headers. Run with `bun run proxy`.
- Adapters use `proxiedFetch` (`src/lib/proxy.ts`). When `VITE_PROXY_URL` is empty it falls through to `fetch`, so the proxy is opt-in.
- When adding a provider, remember to extend `ALLOWED_HOSTS` in **both** `proxy/server.ts` and `functions/forward.ts` (the production Pages Function). The proxy intentionally rejects unknown hosts so it can't be turned into an open relay.

## Deployment
- Production target is Cloudflare Pages, deployed via `.github/workflows/deploy.yml` on every push to `main` (and the feature branch).
- The build runs with `VITE_PROXY_URL=/` so `proxiedFetch` rewrites provider calls to `/forward?url=...`, which is served by `functions/forward.ts` at the same origin.
- Required repo secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Pages project name is hard-coded as `token-dashboard` in the workflow — change there if the project is renamed.
- `public/_redirects` provides the SPA fallback. Functions take precedence over redirects, so `/forward` still hits the proxy function.
