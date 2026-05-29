const COMPACT = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const FULL = new Intl.NumberFormat('en');

export const compactNumber = (n: number): string => COMPACT.format(n);
export const fullNumber = (n: number): string => FULL.format(n);

export function signedPct(pct: number | null | undefined): string {
  if (pct == null || Number.isNaN(pct)) return '—';
  const v = (pct * 100).toFixed(1);
  return `${pct >= 0 ? '+' : ''}${v}%`;
}

export function deltaColor(pct: number | null | undefined): string {
  if (pct == null || Number.isNaN(pct)) return 'text-slate-400';
  if (pct > 0.01) return 'text-emerald-600';
  if (pct < -0.01) return 'text-rose-600';
  return 'text-slate-500';
}
