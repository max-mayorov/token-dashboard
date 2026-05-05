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
bun run build     # production build
bun run typecheck # tsc --noEmit
```
There is no test suite yet — if you add tests, use `bun test`.

## Conventions
- TypeScript strict mode. No `any` unless commented why.
- All provider HTTP calls go through `src/providers/<name>.ts` and return the shared `ProviderUsage` shape from `src/providers/types.ts`. Don't call provider APIs from components.
- Credentials are read/written **only** via `src/lib/credentials.ts`. Never touch `localStorage` directly elsewhere.
- Keep the bundle small: prefer native `fetch` and avoid heavy SDKs in the browser.
- Don't introduce a backend without updating `PLAN.md` first.

## Adding a new provider
1. Add the id and label to `src/providers/registry.ts`.
2. Create `src/providers/<id>.ts` exporting `fetchUsage(creds, range): Promise<ProviderUsage>`.
3. The dashboard picks it up automatically via the registry.
4. Document any CORS limitations in the function's leading comment.

## Memory
Long-lived notes for agents live in `.agent/memory.md`. Update that file when you discover things that future sessions will need (e.g. "OpenAI changed the usage endpoint to X on date Y").

## Git
- Work on branch `claude/ai-token-dashboard-o0AEd`.
- Commit messages: short imperative subject ("add cursor adapter"), optional body.
- Don't open PRs unless asked.
