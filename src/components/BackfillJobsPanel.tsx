import { useEffect, useRef } from 'react';
import { useBackfillJobs } from '../api/hooks';
import { useToast } from './Toast';
import type { BackfillJob } from '../api/schemas';

function pct(j: BackfillJob): number {
  if (j.totalHours === 0) return 0;
  return Math.min(100, Math.round(((j.completedHours + j.failedHours) / j.totalHours) * 100));
}

function statusColor(status: string): string {
  switch (status) {
    case 'COMPLETED': return 'bg-emerald-100 text-emerald-700';
    case 'FAILED':    return 'bg-rose-100 text-rose-700';
    case 'RUNNING':   return 'bg-sky-100 text-sky-700';
    default:          return 'bg-slate-100 text-slate-700';
  }
}

export default function BackfillJobsPanel() {
  const { data: jobs = [], isLoading, isError } = useBackfillJobs();
  const { push } = useToast();
  const prevStatuses = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    for (const j of jobs) {
      const prev = prevStatuses.current.get(j.id);
      if (prev && prev !== j.status && (j.status === 'COMPLETED' || j.status === 'FAILED')) {
        const kind = j.status === 'COMPLETED' ? 'success' : 'error';
        const scope = [j.provider, j.mediaType].filter(Boolean).join('/') || 'all';
        push(kind, `Backfill ${scope} ${j.status.toLowerCase()} — ${j.completedHours} ok, ${j.failedHours} failed`);
      }
      prevStatuses.current.set(j.id, j.status);
    }
  }, [jobs, push]);

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-3 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-700">Recent backfills</h2>
      </div>
      {isLoading && <div className="p-4 text-sm text-slate-500">Loading…</div>}
      {isError && <div className="p-4 text-sm text-rose-600">Failed to load backfill jobs</div>}
      {!isLoading && !isError && jobs.length === 0 && (
        <div className="p-4 text-sm text-slate-500">No backfill jobs yet</div>
      )}
      {jobs.length > 0 && (
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Range (UTC)</th>
              <th className="text-left px-3 py-2 font-medium">Scope</th>
              <th className="text-left px-3 py-2 font-medium">Status</th>
              <th className="text-left px-3 py-2 font-medium">Progress</th>
              <th className="text-right px-3 py-2 font-medium">Started</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => {
              const p = pct(j);
              return (
                <tr key={j.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-mono text-xs text-slate-600">
                    {j.from.replace('T', ' ').replace('Z', '')} → {j.to.replace('T', ' ').replace('Z', '')}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {[j.provider, j.mediaType].filter(Boolean).join('/') || <span className="text-slate-400">all</span>}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${statusColor(j.status)}`}>
                      {j.status}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded overflow-hidden">
                        <div
                          className={`h-full ${j.failedHours > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${p}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums text-slate-600 w-16 text-right">
                        {j.completedHours + j.failedHours}/{j.totalHours}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right text-xs text-slate-500">
                    {j.createdAt.replace('T', ' ').replace(/\.\d+Z?$/, '')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
