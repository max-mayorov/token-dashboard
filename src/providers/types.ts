export type ProviderId = 'anthropic' | 'openai' | 'cursor' | 'copilot';

export type Range = 'week' | 'month';

export type Credential = {
  providerId: ProviderId;
  apiKey: string;
  orgId?: string;
  label?: string;
  addedAt: number;
};

export type UsageDatum = {
  date: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
};

export type ProviderUsage = {
  providerId: ProviderId;
  range: Range;
  data: UsageDatum[];
  totals: { tokens: number; costUsd: number };
  warnings?: string[];
};

export type ProviderAdapter = {
  id: ProviderId;
  label: string;
  docsUrl: string;
  needsOrgId?: boolean;
  fetchUsage: (cred: Credential, range: Range) => Promise<ProviderUsage>;
};
