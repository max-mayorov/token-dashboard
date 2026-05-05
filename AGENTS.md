# AGENTS.md

Guidance for AI coding agents working in this repo.

## What this project is
A browser-only dashboard that visualises AI-token usage across Claude, OpenAI, Cursor and GitHub Copilot. Users paste API keys; the keys live in `localStorage` and are sent only to the matching provider's API. There is no backend.

## Stack
- Bun for install/run/build.
- TanStack Start (Router + Query) on top of Vite + React + TypeScript.
- Recharts for charts.

## Run / build / test
```bash
bun install
bun run dev       # vite dev server on :3000
bun run proxy     # optional CORS-bypassing proxy on :8787 (proxy/server.ts)
bun run build     # production build
bun run typecheck # tsc --noEmit
```

To route every provider call through the proxy, copy `.env.example` to `.env`
(it sets `VITE_PROXY_URL=http://localhost:8787`) and start both `bun run dev`
and `bun run proxy`.
There is no test suite yet — if you add tests, use `bun test`.

## Conventions
- TypeScript strict mode. No `any` unless commented why.
- All provider HTTP calls go through `src/providers/<name>.ts` and return the shared `ProviderUsage` shape from `src/providers/types.ts`. Don't call provider APIs from components.
- Inside an adapter, always go through `proxiedFetch` from `src/lib/proxy.ts` (never call `fetch` directly). It is a no-op when `VITE_PROXY_URL` is unset, so the abstraction is free.
- If you add a new provider, also add its API host to `ALLOWED_HOSTS` in `proxy/server.ts`.
- Credentials are read/written **only** via `src/lib/credentials.ts`. Never touch `localStorage` directly elsewhere.
- Keep the bundle small: prefer native `fetch` and avoid heavy SDKs in the browser.
- Don't introduce a backend without updating `PLAN.md` first.

## Adding a new provider
1. Add the id and label to `src/providers/registry.ts`.
2. Create `src/providers/<id>.ts` exporting `fetchUsage(creds, range): Promise<ProviderUsage>`.
3. The dashboard picks it up automatically via the registry.
4. Document any CORS limitations in the function's leading comment.

## Deployment
- CI: `.github/workflows/deploy.yml` builds with Bun and pushes to Cloudflare Pages via Wrangler. It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repo secrets.
- The deployed build uses the same-origin Pages Function at `/forward` (`functions/forward.ts`) instead of the local Bun proxy. Keep `functions/forward.ts` and `proxy/server.ts` in lock-step — they share an allowlist and forwarded-header set.
- SPA fallback lives in `public/_redirects`; don't delete it or every refresh on a non-root path 404s.

## Memory
Long-lived notes for agents live in `.agent/memory.md`. Update that file when you discover things that future sessions will need (e.g. "OpenAI changed the usage endpoint to X on date Y").

## Git
- Work on branch `claude/ai-token-dashboard-o0AEd`.
- Commit messages: short imperative subject ("add cursor adapter"), optional body.
- Don't open PRs unless asked.
