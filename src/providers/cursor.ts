import type { Credential, ProviderUsage, Range, UsageDatum } from './types';
import { rangeBounds, rangeToDays } from '~/lib/range';
import { proxiedFetch } from '~/lib/proxy';

// Cursor does not publish a stable usage API. We attempt the team daily-usage
// endpoint and degrade gracefully if it fails or is blocked by CORS.
export async function fetchCursorUsage(cred: Credential, range: Range): Promise<ProviderUsage> {
  const { startUnix, endUnix } = rangeBounds(range);
  const warnings: string[] = [];
  const tokenMap = new Map<string, { tokensIn: number; tokensOut: number; cost: number }>();

  try {
    const res = await proxiedFetch('https://api.cursor.com/teams/daily-usage-data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cred.apiKey}`,
      },
      body: JSON.stringify({ startDate: startUnix * 1000, endDate: endUnix * 1000 }),
    });
    if (!res.ok) {
      warnings.push(`Cursor API returned ${res.status}. Cursor's usage API is undocumented and may have changed.`);
    } else {
      const json = (await res.json()) as { data?: Array<{ date: number; inputTokens?: number; outputTokens?: number; totalCents?: number }> };
      for (const row of json.data ?? []) {
        const date = new Date(row.date).toISOString().slice(0, 10);
        const cur = tokenMap.get(date) ?? { tokensIn: 0, tokensOut: 0, cost: 0 };
        tokenMap.set(date, {
          tokensIn: cur.tokensIn + (row.inputTokens ?? 0),
          tokensOut: cur.tokensOut + (row.outputTokens ?? 0),
          cost: cur.cost + ((row.totalCents ?? 0) / 100),
        });
      }
    }
  } catch (err) {
    warnings.push(`Could not reach Cursor — likely a browser CORS block. ${(err as Error).message}`);
  }

  const days = rangeToDays(range);
  const today = new Date();
  const data: UsageDatum[] = Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (days - 1 - i));
    const date = d.toISOString().slice(0, 10);
    const t = tokenMap.get(date) ?? { tokensIn: 0, tokensOut: 0, cost: 0 };
    return { date, tokensIn: t.tokensIn, tokensOut: t.tokensOut, costUsd: t.cost };
  });

  return {
    providerId: 'cursor',
    range,
    data,
    totals: data.reduce(
      (acc, d) => ({ tokens: acc.tokens + d.tokensIn + d.tokensOut, costUsd: acc.costUsd + d.costUsd }),
      { tokens: 0, costUsd: 0 },
    ),
    warnings,
  };
}
