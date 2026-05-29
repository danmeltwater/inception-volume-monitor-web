import { useMemo } from 'react';
import { useBackfillCursors } from '../api/hooks';
import type { BackfillCursor } from '../api/schemas';
import { formatBucket } from '../lib/time';

function relativeFromNow(iso: string, now: number): string {
  const diffMs = now - new Date(iso).getTime();
  const sec = Math.round(diffMs / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const h = Math.round(min / 60);
  if (h < 48) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

function lagColor(hours: number): string {
  if (hours <= 24) return 'text-emerald-700 bg-emerald-100';
  if (hours <= 24 * 7) return 'text-amber-700 bg-amber-100';
  return 'text-rose-700 bg-rose-100';
}

function sortCursors(a: BackfillCursor, b: BackfillCursor): number {
  if (a.hoursBehindNow !== b.hoursBehindNow) return b.hoursBehindNow - a.hoursBehindNow;
  return `${a.provider}/${a.mediaType}`.localeCompare(`${b.provider}/${b.mediaType}`);
}

export default function CronPage() {
  const { data, isLoading, isError } = useBackfillCursors();
  const rows = useMemo(
    () => (data ? [...data.cursors].sort(sortCursors) : []),
    [data],
  );
  const now = data ? new Date(data.generatedAt).getTime() : Date.now();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Cron jobs</h1>
        {data && (
          <span className="text-xs text-slate-500">
            snapshot @ {formatBucket(data.generatedAt, 'hour')} UTC
          </span>
        )}
      </div>

      <section>
        <h2 className="text-sm uppercase tracking-wide text-slate-500 mb-2">
          Self-healing backfill scheduler
        </h2>
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Status</div>
            <div className="mt-1 font-semibold">
              {isLoading ? '…' : data?.scheduler.enabled ? (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Enabled
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <span className="w-2 h-2 rounded-full bg-slate-400" /> Disabled
                </span>
              )}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Cron</div>
            <div className="mt-1 font-mono text-xs text-slate-700">
              {data?.scheduler.cron ?? '—'}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Lookback</div>
            <div className="mt-1 tabular-nums">
              {data ? `${data.scheduler.lookbackDays} d` : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Max hours / tick</div>
            <div className="mt-1 tabular-nums">
              {data ? data.scheduler.maxHoursPerTick : '—'}
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-sm uppercase tracking-wide text-slate-500 mb-2">
          Cursors {data ? `(${data.cursors.length})` : ''}
        </h2>
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Provider</th>
                <th className="text-left px-3 py-2 font-medium">Source</th>
                <th className="text-left px-3 py-2 font-medium">Media</th>
                <th className="text-left px-3 py-2 font-medium">Last completed hour</th>
                <th className="text-right px-3 py-2 font-medium">Lag</th>
                <th className="text-left px-3 py-2 font-medium">Validated</th>
                <th className="text-left px-3 py-2 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={7} className="px-3 py-4 text-slate-500">Loading…</td></tr>
              )}
              {isError && (
                <tr><td colSpan={7} className="px-3 py-4 text-rose-600">Failed to load cursors</td></tr>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <tr><td colSpan={7} className="px-3 py-4 text-slate-500">No cursors yet — the next scheduler tick will seed them</td></tr>
              )}
              {rows.map((c) => (
                <tr
                  key={`${c.provider}-${c.sourceId}-${c.mediaType}`}
                  className="border-t border-slate-100"
                >
                  <td className="px-3 py-2 capitalize">{c.provider}</td>
                  <td className="px-3 py-2 text-slate-600 font-mono text-xs">{c.sourceId}</td>
                  <td className="px-3 py-2 text-slate-600">{c.mediaType}</td>
                  <td className="px-3 py-2 text-slate-600 tabular-nums text-xs">
                    {formatBucket(c.lastCompletedHour, 'hour')}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold tabular-nums ${lagColor(c.hoursBehindNow)}`}>
                      {c.hoursBehindNow} h
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-500 text-xs">{relativeFromNow(c.validatedAt, now)}</td>
                  <td className="px-3 py-2 text-slate-500 text-xs">{relativeFromNow(c.updatedAt, now)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
