import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { UsageDatum } from '~/providers/types';
import { formatNumber } from '~/lib/format';

export function UsageChart({ data }: { data: UsageDatum[] }) {
  return (
    <div style={{ width: '100%', height: 160 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8b949e' }} tickFormatter={(d) => d.slice(5)} />
          <YAxis tick={{ fontSize: 10, fill: '#8b949e' }} tickFormatter={(v) => formatNumber(Number(v))} width={48} />
          <Tooltip
            contentStyle={{ background: '#14181d', border: '1px solid #262d36', borderRadius: 6, fontSize: 12 }}
            labelStyle={{ color: '#8b949e' }}
            formatter={(v: number) => formatNumber(v)}
          />
          <Bar dataKey="tokensIn" stackId="t" fill="#58a6ff" name="Input" />
          <Bar dataKey="tokensOut" stackId="t" fill="#3fb950" name="Output" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
