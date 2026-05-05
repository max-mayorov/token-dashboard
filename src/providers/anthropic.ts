import type { Credential, ProviderUsage, Range, UsageDatum } from './types';
import { rangeBounds, rangeToDays } from '~/lib/range';
import { proxiedFetch } from '~/lib/proxy';

// Uses the Admin API: GET /v1/organizations/usage_report/messages
// Requires an admin API key. Browser CORS may block; we surface a warning.
export async function fetchAnthropicUsage(cred: Credential, range: Range): Promise<ProviderUsage> {
  const { startUnix } = rangeBounds(range);
  const url = new URL('https://api.anthropic.com/v1/organizations/usage_report/messages');
  url.searchParams.set('starting_at', new Date(startUnix * 1000).toISOString());
  url.searchParams.set('bucket_width', '1d');

  const warnings: string[] = [];
  let data: UsageDatum[] = [];

  try {
    const res = await proxiedFetch(url.toString(), {
      headers: {
        'x-api-key': cred.apiKey,
        'anthropic-version': '2023-06-01',
      },
    });
    if (!res.ok) {
      warnings.push(`Anthropic API returned ${res.status}: ${await res.text()}`);
    } else {
      const json = (await res.json()) as { data?: Array<{ starting_at: string; results?: Array<{ uncached_input_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number; output_tokens?: number }> }> };
      data = (json.data ?? []).map((bucket) => {
        const tokensIn = (bucket.results ?? []).reduce((s, r) => s + (r.uncached_input_tokens ?? 0) + (r.cache_creation_input_tokens ?? 0) + (r.cache_read_input_tokens ?? 0), 0);
        const tokensOut = (bucket.results ?? []).reduce((s, r) => s + (r.output_tokens ?? 0), 0);
        return {
          date: bucket.starting_at.slice(0, 10),
          tokensIn,
          tokensOut,
          costUsd: 0,
        };
      });
    }
  } catch (err) {
    warnings.push(`Could not reach Anthropic — likely a browser CORS block. ${(err as Error).message}`);
  }

  if (data.length === 0) data = padEmpty(range);

  return {
    providerId: 'anthropic',
    range,
    data,
    totals: totals(data),
    warnings,
  };
}

function padEmpty(range: Range): UsageDatum[] {
  const days = rangeToDays(range);
  const today = new Date();
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (days - 1 - i));
    return { date: d.toISOString().slice(0, 10), tokensIn: 0, tokensOut: 0, costUsd: 0 };
  });
}

function totals(data: UsageDatum[]) {
  return data.reduce(
    (acc, d) => ({ tokens: acc.tokens + d.tokensIn + d.tokensOut, costUsd: acc.costUsd + d.costUsd }),
    { tokens: 0, costUsd: 0 },
  );
}
