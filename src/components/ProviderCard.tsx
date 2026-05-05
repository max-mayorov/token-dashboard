import { useQuery } from '@tanstack/react-query';
import type { Credential, Range } from '~/providers/types';
import { PROVIDERS } from '~/providers/registry';
import { UsageChart } from './UsageChart';
import { formatNumber, formatUsd } from '~/lib/format';

export function ProviderCard({ cred, range }: { cred: Credential; range: Range }) {
  const provider = PROVIDERS[cred.providerId];

  const query = useQuery({
    queryKey: ['usage', cred.providerId, cred.apiKey.slice(-4), range],
    queryFn: () => provider.fetchUsage(cred, range),
  });

  return (
    <div className="card">
      <h2>{provider.label}</h2>

      {query.isLoading && <div className="muted">Loading…</div>}

      {query.data && (
        <>
          <div className="total">{formatNumber(query.data.totals.tokens)}</div>
          <div className="sub">
            tokens · {formatUsd(query.data.totals.costUsd)} ·{' '}
            {range === 'week' ? 'last 7 days' : 'last 30 days'}
          </div>
          {query.data.warnings?.map((w, i) => (
            <div key={i} className="banner">
              {w}
            </div>
          ))}
          <UsageChart data={query.data.data} />
        </>
      )}

      {query.error && (
        <div className="banner bad">
          {(query.error as Error).message}
        </div>
      )}
    </div>
  );
}
