// Routes provider calls through a proxy when `VITE_PROXY_URL` is set.
//
//   VITE_PROXY_URL unset / empty   → direct fetch (default in dev)
//   VITE_PROXY_URL=http://host:p   → external proxy, e.g. proxy/server.ts
//   VITE_PROXY_URL=/               → same-origin Pages Function at /forward
//                                    (used in production deploys)

const RAW = (import.meta.env.VITE_PROXY_URL ?? '').trim();
const PROXY_BASE = RAW.replace(/\/$/, '');
export const isProxied = RAW.length > 0;

export function proxiedFetch(target: string, init?: RequestInit): Promise<Response> {
  if (!isProxied) return fetch(target, init);
  return fetch(`${PROXY_BASE}/forward?url=${encodeURIComponent(target)}`, init);
}
