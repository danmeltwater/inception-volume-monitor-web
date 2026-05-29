import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTopDrops } from '../api/hooks';
import { compactNumber, deltaColor, signedPct } from '../lib/format';
import type { TopDropRow } from '../api/schemas';

interface Props {
  window: string;
  limit: number;
  clickable?: boolean;
}

type SortKey = 'provider' | 'source' | 'mediaType' | 'currentTotal' | 'previousTotal' | 'delta' | 'deltaPct';
type SortDir = 'asc' | 'desc';

const COLUMNS: { key: SortKey; label: string; align: 'left' | 'right' }[] = [
  { key: 'provider', label: 'Provider', align: 'left' },
  { key: 'source', label: 'Source', align: 'left' },
  { key: 'mediaType', label: 'Media', align: 'left' },
  { key: 'currentTotal', label: 'Current', align: 'right' },
  { key: 'previousTotal', label: 'Previous', align: 'right' },
  { key: 'delta', label: 'Δ', align: 'right' },
  { key: 'deltaPct', label: 'Δ %', align: 'right' },
];

function compare(a: TopDropRow, b: TopDropRow, key: SortKey, dir: SortDir): number {
  const av = a[key];
  const bv = b[key];
  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;
  let cmp: number;
  if (typeof av === 'number' && typeof bv === 'number') cmp = av - bv;
  else cmp = String(av).localeCompare(String(bv));
  return dir === 'asc' ? cmp : -cmp;
}

export default function TopDropsTable({ window, limit, clickable = true }: Props) {
  const { data, isLoading, isError } = useTopDrops({ window, limit });
  const navigate = useNavigate();
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const rows = useMemo(() => {
    if (!data) return data;
    if (!sortKey) return data;
    return [...data].sort((a, b) => compare(a, b, sortKey, sortDir));
  }, [data, sortKey, sortDir]);

  const onSort = (k: SortKey) => {
    if (sortKey === k) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(k);
      setSortDir(k === 'provider' || k === 'source' || k === 'mediaType' ? 'asc' : 'desc');
    }
  };

  const arrow = (k: SortKey) => (sortKey === k ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '');

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
          <tr>
            {COLUMNS.map((c) => (
              <th
                key={c.key}
                scope="col"
                aria-sort={sortKey === c.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                className={`${c.align === 'right' ? 'text-right' : 'text-left'} px-3 py-2 font-medium`}
              >
                <button
                  type="button"
                  onClick={() => onSort(c.key)}
                  className="inline-flex items-center gap-1 hover:text-slate-900 focus:outline-none focus:underline"
                >
                  <span>{c.label}</span>
                  <span aria-hidden="true" className="text-[10px]">{arrow(c.key)}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading && (
            <tr><td colSpan={COLUMNS.length} className="px-3 py-4 text-slate-500">Loading…</td></tr>
          )}
          {isError && (
            <tr><td colSpan={COLUMNS.length} className="px-3 py-4 text-rose-600">Failed to load</td></tr>
          )}
          {rows && rows.length === 0 && (
            <tr><td colSpan={COLUMNS.length} className="px-3 py-4 text-slate-500">No drops in window</td></tr>
          )}
          {rows?.map((r, i) => (
            <tr
              key={`${r.provider}-${r.source ?? '_'}-${r.mediaType}-${i}`}
              className={`border-t border-slate-100 ${clickable ? 'cursor-pointer hover:bg-slate-50' : ''}`}
              onClick={clickable ? () => navigate(`/providers/${r.provider}`) : undefined}
            >
              <td className="px-3 py-2 capitalize">{r.provider}</td>
              <td className="px-3 py-2 text-slate-600">{r.source ?? '—'}</td>
              <td className="px-3 py-2 text-slate-600">{r.mediaType}</td>
              <td className="px-3 py-2 text-right tabular-nums">{compactNumber(r.currentTotal)}</td>
              <td className="px-3 py-2 text-right tabular-nums text-slate-500">{compactNumber(r.previousTotal)}</td>
              <td className={`px-3 py-2 text-right tabular-nums ${deltaColor(r.deltaPct)}`}>{compactNumber(r.delta)}</td>
              <td className={`px-3 py-2 text-right tabular-nums font-semibold ${deltaColor(r.deltaPct)}`}>{signedPct(r.deltaPct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
