import type { Range } from '~/providers/types';

export function RangeToggle({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <div className="toggle" role="tablist" aria-label="Time range">
      <button className={value === 'week' ? 'active' : ''} onClick={() => onChange('week')}>
        Last 7 days
      </button>
      <button className={value === 'month' ? 'active' : ''} onClick={() => onChange('month')}>
        Last 30 days
      </button>
    </div>
  );
}
