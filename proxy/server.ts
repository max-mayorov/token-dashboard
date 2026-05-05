// Minimal Bun proxy. Forwards requests to a whitelisted set of provider hosts
// and tacks on CORS headers so the dashboard can call vendor APIs from the
// browser without each vendor's CORS policy getting in the way.
//
// Run with: bun run proxy   (defaults to :8787)
//
// Usage from the browser:
//   GET  http://localhost:8787/forward?url=<encoded-target-url>
//   POST http://localhost:8787/forward?url=<encoded-target-url>   (body forwarded)
//
// The Authorization / x-api-key / anthropic-version / etc headers from the
// browser request are forwarded verbatim. Nothing is logged or persisted.

const PORT = Number(process.env.PROXY_PORT ?? 8787);

const ALLOWED_HOSTS = new Set([
  'api.anthropic.com',
  'api.openai.com',
  'api.cursor.com',
  'api.github.com',
]);

const FORWARDED_HEADERS = [
  'authorization',
  'x-api-key',
  'anthropic-version',
  'openai-organization',
  'openai-beta',
  'accept',
  'content-type',
  'x-github-api-version',
];

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Max-Age': '86400',
};

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(req.url);
    if (url.pathname === '/health') {
      return new Response('ok', { headers: CORS_HEADERS });
    }
    if (url.pathname !== '/forward') {
      return new Response('not found', { status: 404, headers: CORS_HEADERS });
    }

    const target = url.searchParams.get('url');
    if (!target) {
      return new Response('missing ?url=', { status: 400, headers: CORS_HEADERS });
    }

    let parsed: URL;
    try {
      parsed = new URL(target);
    } catch {
      return new Response('invalid target url', { status: 400, headers: CORS_HEADERS });
    }
    if (!ALLOWED_HOSTS.has(parsed.host)) {
      return new Response(`host not allowed: ${parsed.host}`, { status: 400, headers: CORS_HEADERS });
    }

    const forwardHeaders: Record<string, string> = {};
    for (const name of FORWARDED_HEADERS) {
      const v = req.headers.get(name);
      if (v) forwardHeaders[name] = v;
    }

    const init: RequestInit = {
      method: req.method,
      headers: forwardHeaders,
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      init.body = await req.arrayBuffer();
    }

    let upstream: Response;
    try {
      upstream = await fetch(parsed.toString(), init);
    } catch (err) {
      return new Response(`upstream fetch failed: ${(err as Error).message}`, {
        status: 502,
        headers: CORS_HEADERS,
      });
    }

    const out = new Headers(upstream.headers);
    for (const [k, v] of Object.entries(CORS_HEADERS)) out.set(k, v);
    return new Response(upstream.body, { status: upstream.status, headers: out });
  },
});

console.log(`token-dashboard proxy listening on http://localhost:${server.port}`);
console.log(`allowed hosts: ${[...ALLOWED_HOSTS].join(', ')}`);
