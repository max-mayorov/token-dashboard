import type { Credential, ProviderUsage, Range, UsageDatum } from './types';
import { rangeBounds, rangeToDays } from '~/lib/range';
import { proxiedFetch } from '~/lib/proxy';

// Uses the Usage API: GET /v1/organization/usage/completions and /v1/organization/usage/costs
// Requires an admin (sk-admin-…) key. CORS may block; we surface a warning.
export async function fetchOpenAIUsage(cred: Credential, range: Range): Promise<ProviderUsage> {
  const { startUnix } = rangeBounds(range);
  const warnings: string[] = [];

  const tokenMap = new Map<string, { tokensIn: number; tokensOut: number }>();
  const costMap = new Map<string, number>();

  try {
    const tokenUrl = new URL('https://api.openai.com/v1/organization/usage/completions');
    tokenUrl.searchParams.set('start_time', String(startUnix));
    tokenUrl.searchParams.set('bucket_width', '1d');
    const headers: Record<string, string> = { Authorization: `Bearer ${cred.apiKey}` };
    if (cred.orgId) headers['OpenAI-Organization'] = cred.orgId;

    const res = await proxiedFetch(tokenUrl.toString(), { headers });
    if (!res.ok) {
      warnings.push(`OpenAI usage API returned ${res.status}: ${await res.text()}`);
    } else {
      const json = (await res.json()) as { data?: Array<{ start_time: number; results?: Array<{ input_tokens?: number; output_tokens?: number }> }> };
      for (const bucket of json.data ?? []) {
        const date = new Date(bucket.start_time * 1000).toISOString().slice(0, 10);
        const tokensIn = (bucket.results ?? []).reduce((s, r) => s + (r.input_tokens ?? 0), 0);
        const tokensOut = (bucket.results ?? []).reduce((s, r) => s + (r.output_tokens ?? 0), 0);
        const cur = tokenMap.get(date) ?? { tokensIn: 0, tokensOut: 0 };
        tokenMap.set(date, { tokensIn: cur.tokensIn + tokensIn, tokensOut: cur.tokensOut + tokensOut });
      }
    }
  } catch (err) {
    warnings.push(`Could not reach OpenAI usage API — likely a browser CORS block. ${(err as Error).message}`);
  }

  try {
    const costUrl = new URL('https://api.openai.com/v1/organization/costs');
    costUrl.searchParams.set('start_time', String(startUnix));
    costUrl.searchParams.set('bucket_width', '1d');
    const headers: Record<string, string> = { Authorization: `Bearer ${cred.apiKey}` };
    if (cred.orgId) headers['OpenAI-Organization'] = cred.orgId;

    const res = await proxiedFetch(costUrl.toString(), { headers });
    if (res.ok) {
      const json = (await res.json()) as { data?: Array<{ start_time: number; results?: Array<{ amount?: { value?: number } }> }> };
      for (const bucket of json.data ?? []) {
        const date = new Date(bucket.start_time * 1000).toISOString().slice(0, 10);
        const value = (bucket.results ?? []).reduce((s, r) => s + (r.amount?.value ?? 0), 0);
        costMap.set(date, (costMap.get(date) ?? 0) + value);
      }
    }
  } catch {
    // costs are best-effort
  }

  const dates = pad(range);
  const data: UsageDatum[] = dates.map((date) => {
    const t = tokenMap.get(date) ?? { tokensIn: 0, tokensOut: 0 };
    return { date, tokensIn: t.tokensIn, tokensOut: t.tokensOut, costUsd: costMap.get(date) ?? 0 };
  });

  return {
    providerId: 'openai',
    range,
    data,
    totals: data.reduce(
      (acc, d) => ({ tokens: acc.tokens + d.tokensIn + d.tokensOut, costUsd: acc.costUsd + d.costUsd }),
      { tokens: 0, costUsd: 0 },
    ),
    warnings,
  };
}

function pad(range: Range): string[] {
  const days = rangeToDays(range);
  const today = new Date();
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (days - 1 - i));
    return d.toISOString().slice(0, 10);
  });
}
