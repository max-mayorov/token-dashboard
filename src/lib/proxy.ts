// If `VITE_PROXY_URL` is set at build/dev time, all provider calls are routed
// through `${VITE_PROXY_URL}/forward?url=<encoded>` instead of going direct.
// See proxy/server.ts.

const PROXY_URL = (import.meta.env.VITE_PROXY_URL ?? '').replace(/\/$/, '');

export function proxiedFetch(target: string, init?: RequestInit): Promise<Response> {
  if (!PROXY_URL) return fetch(target, init);
  const wrapped = `${PROXY_URL}/forward?url=${encodeURIComponent(target)}`;
  return fetch(wrapped, init);
}

export const isProxied = Boolean(PROXY_URL);
