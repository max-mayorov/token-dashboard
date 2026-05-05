import { useState } from 'react';
import { useCredentials } from '~/lib/credentials';
import { PROVIDERS, PROVIDER_IDS } from '~/providers/registry';
import type { ProviderId } from '~/providers/types';

export function ConnectionForm() {
  const { upsert } = useCredentials();
  const [providerId, setProviderId] = useState<ProviderId>('anthropic');
  const [apiKey, setApiKey] = useState('');
  const [orgId, setOrgId] = useState('');

  const provider = PROVIDERS[providerId];

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!apiKey.trim()) return;
    upsert({
      providerId,
      apiKey: apiKey.trim(),
      orgId: orgId.trim() || undefined,
      addedAt: Date.now(),
    });
    setApiKey('');
    setOrgId('');
  }

  return (
    <form className="connection" onSubmit={onSubmit}>
      <select value={providerId} onChange={(e) => setProviderId(e.target.value as ProviderId)}>
        {PROVIDER_IDS.map((id) => (
          <option key={id} value={id}>
            {PROVIDERS[id].label}
          </option>
        ))}
      </select>
      <input
        type="password"
        placeholder={`${provider.label} API key`}
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        autoComplete="off"
      />
      <button type="submit">Save</button>
      {provider.needsOrgId && (
        <input
          style={{ gridColumn: '1 / span 3' }}
          type="text"
          placeholder={
            providerId === 'copilot' ? 'GitHub org slug (optional)' : 'Organization ID (optional)'
          }
          value={orgId}
          onChange={(e) => setOrgId(e.target.value)}
        />
      )}
    </form>
  );
}
