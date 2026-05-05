import type { ProviderAdapter, ProviderId } from './types';
import { fetchAnthropicUsage } from './anthropic';
import { fetchOpenAIUsage } from './openai';
import { fetchCursorUsage } from './cursor';
import { fetchCopilotUsage } from './copilot';

export const PROVIDERS: Record<ProviderId, ProviderAdapter> = {
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    docsUrl: 'https://docs.anthropic.com/en/api/admin-api/usage-cost/get-messages-usage-report',
    fetchUsage: fetchAnthropicUsage,
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    docsUrl: 'https://platform.openai.com/docs/api-reference/usage',
    needsOrgId: true,
    fetchUsage: fetchOpenAIUsage,
  },
  cursor: {
    id: 'cursor',
    label: 'Cursor',
    docsUrl: 'https://cursor.com/settings',
    fetchUsage: fetchCursorUsage,
  },
  copilot: {
    id: 'copilot',
    label: 'GitHub Copilot',
    docsUrl: 'https://docs.github.com/en/rest/copilot/copilot-usage',
    needsOrgId: true,
    fetchUsage: fetchCopilotUsage,
  },
};

export const PROVIDER_IDS: ProviderId[] = ['anthropic', 'openai', 'cursor', 'copilot'];
