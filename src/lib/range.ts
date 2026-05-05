import type { Range } from '~/providers/types';

export function rangeToDays(range: Range): number {
  return range === 'week' ? 7 : 30;
}

export function rangeBounds(range: Range): { startUnix: number; endUnix: number; startISO: string; endISO: string } {
  const end = new Date();
  const start = new Date(end);
  start.setDate(end.getDate() - rangeToDays(range));
  return {
    startUnix: Math.floor(start.getTime() / 1000),
    endUnix: Math.floor(end.getTime() / 1000),
    startISO: start.toISOString(),
    endISO: end.toISOString(),
  };
}

export function emptySeries(range: Range): { date: string }[] {
  const days = rangeToDays(range);
  const out: { date: string }[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({ date: d.toISOString().slice(0, 10) });
  }
  return out;
}
