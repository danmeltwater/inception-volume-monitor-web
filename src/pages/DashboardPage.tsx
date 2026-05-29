import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import DeltaKpiCard from '../components/DeltaKpiCard';
import ProviderFilterBar from '../components/ProviderFilterBar';
import RangePicker, { RangeWindow } from '../components/RangePicker';
import TopDropsTable from '../components/TopDropsTable';
import VolumeChart, { ChartSeries } from '../components/VolumeChart';
import { apiGet } from '../api/client';
import { useProviders } from '../api/hooks';
import { VolumesResponse } from '../api/schemas';
import { rangeFromWindow } from '../lib/time';

const PALETTE = [
  '#dc2626', '#f97316', '#2563eb', '#0ea5e9',
  '#16a34a', '#a855f7', '#ec4899', '#facc15',
  '#14b8a6', '#7c3aed',
];

function qs(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') sp.append(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export default function DashboardPage() {
  const [provider, setProvider] = useState<string | 'all'>('all');
  const [window, setWindow] = useState<RangeWindow>('24h');
  const { from, to } = useMemo(() => rangeFromWindow(window), [window]);
  const granularity: 'hour' | 'day' = window === '24h' ? 'hour' : 'day';

  const { data: providers = [] } = useProviders();

  const seriesDefs = useMemo(
    () => providers.flatMap((p) => p.mediaTypes.map((m) => ({ provider: p.name, mediaType: m }))),
    [providers]
  );

  const queries = useQueries({
    queries: seriesDefs.map((d) => ({
      queryKey: ['volumes', { provider: d.provider, mediaType: d.mediaType, from, to, granularity }],
      queryFn: async () =>
        VolumesResponse.parse(
          await apiGet(`/api/v1/volumes${qs({ provider: d.provider, mediaType: d.mediaType, from, to, granularity })}`)
        ),
    })),
  });

  const series: ChartSeries[] = seriesDefs
    .map((d, i) => ({
      key: `${d.provider}/${d.mediaType}`,
      label: `${d.provider} · ${d.mediaType}`,
      color: PALETTE[i % PALETTE.length],
      points: queries[i]?.data?.points ?? [],
    }))
    .filter((s) => provider === 'all' || s.key.startsWith(`${provider}/`));

  const loading = queries.some((q) => q.isLoading);
  const errored = queries.some((q) => q.isError);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
        <div className="ml-auto flex gap-3">
          <ProviderFilterBar value={provider} onChange={setProvider} />
          <RangePicker value={window} onChange={setWindow} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DeltaKpiCard title="All providers" window={window} />
        {providers.map((p) => (
          <DeltaKpiCard key={p.name} title={p.name} provider={p.name} window={window} />
        ))}
      </div>

      <section>
        <h2 className="text-sm uppercase tracking-wide text-slate-500 mb-2">Volume</h2>
        <VolumeChart series={series} granularity={granularity} loading={loading} error={errored} />
      </section>

      <section>
        <h2 className="text-sm uppercase tracking-wide text-slate-500 mb-2">Top drops (24 h)</h2>
        <TopDropsTable window="24h" limit={5} />
      </section>
    </div>
  );
}
