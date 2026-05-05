import { createFileRoute } from '@tanstack/react-router';
import { useCredentials } from '~/lib/credentials';
import { ConnectionForm } from '~/components/ConnectionForm';
import { PROVIDERS } from '~/providers/registry';
import { maskKey } from '~/lib/format';

export const Route = createFileRoute('/connections')({
  component: Connections,
});

function Connections() {
  const { credentials, remove } = useCredentials();

  return (
    <>
      <ConnectionForm />

      <div className="muted" style={{ fontSize: 12, marginBottom: 12 }}>
        Keys are kept in this browser's <span className="mono">localStorage</span> and never sent anywhere
        except the matching provider's API. Some provider APIs (notably OpenAI and Anthropic admin endpoints)
        may not allow direct browser requests; if a card shows a CORS warning, you'll need a small proxy.
      </div>

      {credentials.length === 0 ? (
        <div className="empty">
          <p>No connections saved yet.</p>
        </div>
      ) : (
        <div className="connections-list">
          {credentials.map((c) => (
            <div className="connection-row" key={c.providerId}>
              <strong>{PROVIDERS[c.providerId].label}</strong>
              <span className="key">{maskKey(c.apiKey)}</span>
              {c.orgId && <span className="muted" style={{ fontSize: 12 }}>org: {c.orgId}</span>}
              <button onClick={() => remove(c.providerId)}>Remove</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
