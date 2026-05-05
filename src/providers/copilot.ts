import type { Credential, ProviderUsage, Range, UsageDatum } from './types';
import { rangeToDays } from '~/lib/range';
import { proxiedFetch } from '~/lib/proxy';

// GitHub Copilot exposes seat & request counts (no raw token figures).
// We render whatever GitHub returns from /user/copilot/billing or the org variant
// (when an `orgId` is provided as a slug).
export async function fetchCopilotUsage(cred: Credential, range: Range): Promise<ProviderUsage> {
  const warnings: string[] = [];
  const headers: Record<string, string> = {
    Authorization: `Bearer ${cred.apiKey}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  let totalRequests = 0;
  let breakdown: Array<{ date: string; requests: number }> = [];

  try {
    const path = cred.orgId
      ? `https://api.github.com/orgs/${encodeURIComponent(cred.orgId)}/copilot/usage`
      : 'https://api.github.com/user/copilot/usage';
    const res = await proxiedFetch(path, { headers });
    if (!res.ok) {
      warnings.push(`GitHub returned ${res.status}: ${await res.text()}`);
    } else {
      const json = (await res.json()) as Array<{ day: string; total_suggestions_count?: number; total_chat_turns?: number }>;
      breakdown = json.map((row) => ({
        date: row.day,
        requests: (row.total_suggestions_count ?? 0) + (row.total_chat_turns ?? 0),
      }));
      totalRequests = breakdown.reduce((s, r) => s + r.requests, 0);
    }
  } catch (err) {
    warnings.push(`Could not reach GitHub — likely a browser CORS block. ${(err as Error).message}`);
  }

  if (breakdown.length === 0) {
    warnings.push('Copilot does not publish per-token counts; this card shows requests/turns when available.');
  }

  const days = rangeToDays(range);
  const today = new Date();
  const map = new Map(breakdown.map((b) => [b.date, b.requests]));
  const data: UsageDatum[] = Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (days - 1 - i));
    const date = d.toISOString().slice(0, 10);
    return { date, tokensIn: map.get(date) ?? 0, tokensOut: 0, costUsd: 0 };
  });

  return {
    providerId: 'copilot',
    range,
    data,
    totals: { tokens: totalRequests, costUsd: 0 },
    warnings,
  };
}
