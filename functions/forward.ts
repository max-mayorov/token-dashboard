/// <reference types="@cloudflare/workers-types" />
// Cloudflare Pages Function — mirrors proxy/server.ts.
// Forwards GET|POST /forward?url=<target> to a fixed allowlist of provider
// hosts and adds permissive CORS headers. Auth headers from the browser are
// passed through verbatim. Nothing is logged or persisted.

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

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Max-Age': '86400',
};

export const onRequest: PagesFunction = async ({ request }) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS });
  }

  const url = new URL(request.url);
  const target = url.searchParams.get('url');
  if (!target) {
    return new Response('missing ?url=', { status: 400, headers: CORS });
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    return new Response('invalid target url', { status: 400, headers: CORS });
  }
  if (!ALLOWED_HOSTS.has(parsed.host)) {
    return new Response(`host not allowed: ${parsed.host}`, { status: 400, headers: CORS });
  }

  const forwardHeaders: Record<string, string> = {};
  for (const name of FORWARDED_HEADERS) {
    const v = request.headers.get(name);
    if (v) forwardHeaders[name] = v;
  }

  const init: RequestInit = { method: request.method, headers: forwardHeaders };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(parsed.toString(), init);
  } catch (err) {
    return new Response(`upstream fetch failed: ${(err as Error).message}`, {
      status: 502,
      headers: CORS,
    });
  }

  const out = new Headers(upstream.headers);
  for (const [k, v] of Object.entries(CORS)) out.set(k, v);
  return new Response(upstream.body, { status: upstream.status, headers: out });
};
