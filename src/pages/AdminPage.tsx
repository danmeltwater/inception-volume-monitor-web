import { useMemo, useState } from 'react';
import ApiKeyCard from '../components/ApiKeyCard';
import BackfillDialog from '../components/BackfillDialog';
import BackfillJobsPanel from '../components/BackfillJobsPanel';
import ProvidersTable from '../components/ProvidersTable';
import { usePrometheus } from '../api/hooks';

interface Metric {
  name: string;
  labels: string;
  value: string;
}

function parseMetrics(text: string | undefined): Metric[] {
  if (!text) return [];
  const lines = text.split('\n');
  const out: Metric[] = [];
  for (const line of lines) {
    if (!line || line.startsWith('#')) continue;
    if (!line.startsWith('inception_collector_')) continue;
    const match = line.match(/^([a-zA-Z_:][a-zA-Z0-9_:]*)(\{[^}]*\})?\s+(.+)$/);
    if (!match) continue;
    out.push({ name: match[1], labels: match[2] ?? '', value: match[3].trim() });
  }
  return out;
}

export default function AdminPage() {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = usePrometheus();
  const metrics = useMemo(() => parseMetrics(data), [data]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Admin</h1>
        <button
          onClick={() => setOpen(true)}
          className="ml-auto px-3 py-1.5 rounded bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
        >
          Trigger backfill…
        </button>
      </div>

      <ApiKeyCard />

      <ProvidersTable />

      <BackfillJobsPanel />

      <section>
        <h2 className="text-sm uppercase tracking-wide text-slate-500 mb-2">Collector metrics</h2>
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          {isLoading && <div className="p-4 text-sm text-slate-500">Loading…</div>}
          {isError && <div className="p-4 text-sm text-rose-600">Failed to load /actuator/prometheus</div>}
          {!isLoading && !isError && metrics.length === 0 && (
            <div className="p-4 text-sm text-slate-500">No inception_collector_* metrics exposed yet</div>
          )}
          {metrics.length > 0 && (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Metric</th>
                  <th className="text-left px-3 py-2 font-medium">Labels</th>
                  <th className="text-right px-3 py-2 font-medium">Value</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map((m, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-mono text-xs">{m.name}</td>
                    <td className="px-3 py-2 font-mono text-xs text-slate-500">{m.labels}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{m.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <BackfillDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
