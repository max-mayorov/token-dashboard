import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useCredentials } from '~/lib/credentials';
import type { Range } from '~/providers/types';
import { RangeToggle } from '~/components/RangeToggle';
import { ProviderCard } from '~/components/ProviderCard';
import { isProxied } from '~/lib/proxy';

export const Route = createFileRoute('/')({
  component: Dashboard,
});

function Dashboard() {
  const { credentials } = useCredentials();
  const [range, setRange] = useState<Range>('week');

  if (credentials.length === 0) {
    return (
      <div className="empty">
        <h2>No providers connected yet</h2>
        <p>
          Add an API key on the <Link to="/connections">Connections</Link> page to start tracking your AI token usage.
        </p>
        <p className="muted" style={{ fontSize: 12 }}>
          Keys are stored only in this browser's <span className="mono">localStorage</span> and sent only to the matching provider's API.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="toolbar">
        <RangeToggle value={range} onChange={setRange} />
        <span className="muted" style={{ fontSize: 13 }}>
          {credentials.length} provider{credentials.length === 1 ? '' : 's'} connected
          {isProxied && ' · via local proxy'}
        </span>
      </div>
      <div className="grid">
        {credentials.map((c) => (
          <ProviderCard key={c.providerId} cred={c} range={range} />
        ))}
      </div>
    </>
  );
}
