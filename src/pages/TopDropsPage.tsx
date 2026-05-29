import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import TopDropsTable from '../components/TopDropsTable';

type WindowOpt = '24h' | '7d';

function clampLimit(n: number): number {
  if (!Number.isFinite(n)) return 10;
  return Math.max(1, Math.min(100, Math.floor(n)));
}

export default function TopDropsPage() {
  const [params, setParams] = useSearchParams();
  const rawWindow = params.get('window');
  const window: WindowOpt = rawWindow === '7d' ? '7d' : '24h';
  const limit = clampLimit(Number(params.get('limit') ?? 10));

  const update = useCallback(
    (next: { window?: WindowOpt; limit?: number }) => {
      setParams(
        (prev) => {
          const sp = new URLSearchParams(prev);
          if (next.window !== undefined) sp.set('window', next.window);
          if (next.limit !== undefined) sp.set('limit', String(clampLimit(next.limit)));
          return sp;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Top drops</h1>
        <div className="ml-auto flex items-center gap-3">
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 shadow-sm">
            {(['24h', '7d'] as const).map((w) => (
              <button
                key={w}
                onClick={() => update({ window: w })}
                className={`px-3 py-1.5 rounded text-sm font-medium ${
                  window === w ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Limit
            <input
              type="number"
              min={1}
              max={100}
              value={limit}
              onChange={(e) => update({ limit: Number(e.target.value) || 1 })}
              className="w-20 border border-slate-300 rounded px-2 py-1 text-sm"
            />
          </label>
        </div>
      </div>

      <TopDropsTable window={window} limit={limit} />
    </div>
  );
}
