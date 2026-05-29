import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import DeltaKpiCard from '../components/DeltaKpiCard';
import RangePicker, { RangeWindow } from '../components/RangePicker';
import VolumeChart, { ChartSeries } from '../components/VolumeChart';
import { apiGet } from '../api/client';
import { useProviders } from '../api/hooks';
import { VolumesResponse } from '../api/schemas';
import { rangeFromWindow, formatBucket } from '../lib/time';
import { compactNumber, fullNumber } from '../lib/format';

const COLORS = ['#dc2626', '#f97316', '#0ea5e9', '#2563eb', '#16a34a', '#a855f7', '#ec4899', '#facc15'];

function qs(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') sp.append(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export default function ProviderPage() {
  const { provider = '' } = useParams<{ provider: string }>();
  const { data: providers = [], isLoading: providersLoading } = useProviders();
  const matched = providers.find((p) => p.name === provider);
  const mediaTypes: string[] = matched?.mediaTypes ?? [];

  const [tab, setTab] = useState<'all' | string>('all');
  const [window, setWindow] = useState<RangeWindow>('24h');
  const { from, to } = useMemo(() => rangeFromWindow(window), [window]);
  const granularity: 'hour' | 'day' = window === '24h' ? 'hour' : 'day';

  const queries = useQueries({
    queries: mediaTypes.map((mt) => ({
      queryKey: ['volumes', { provider, mediaType: mt, from, to, granularity }],
      queryFn: async () =>
        VolumesResponse.parse(
          await apiGet(`/api/v1/volumes${qs({ provider, mediaType: mt, from, to, granularity })}`)
        ),
    })),
  });

  const tabs: ('all' | string)[] = ['all', ...mediaTypes];

  const series: ChartSeries[] = mediaTypes
    .map((m, i) => ({
      key: m,
      label: `${provider} · ${m}`,
      color: COLORS[i % COLORS.length],
      points: queries[i]?.data?.points ?? [],
    }))
    .filter((s) => tab === 'all' || tab === s.key);

  const rows = (() => {
    const map = new Map<string, { bucket: string; values: Record<string, number> }>();
    mediaTypes.forEach((m, i) => {
      for (const p of queries[i]?.data?.points ?? []) {
        const row = map.get(p.bucket) ?? { bucket: p.bucket, values: {} };
        row.values[m] = p.count;
        map.set(p.bucket, row);
      }
    });
    return Array.from(map.values()).sort((a, b) => b.bucket.localeCompare(a.bucket));
  })();

  if (!providersLoading && !matched) {
    return (
      <div className="space-y-3">
        <Link to="/" className="text-sm text-slate-500 hover:text-slate-900">← Dashboard</Link>
        <div className="rounded-md bg-yellow-50 border border-yellow-200 px-3 py-2 text-sm text-yellow-800">
          Unknown provider: <code className="font-mono">{provider}</code>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/" className="text-sm text-slate-500 hover:text-slate-900">← Dashboard</Link>
        <h1 className="text-xl font-semibold text-slate-900 capitalize">{provider}</h1>
        <div className="ml-auto"><RangePicker value={window} onChange={setWindow} /></div>
      </div>

      <div className={`grid grid-cols-1 gap-4 ${mediaTypes.length >= 2 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        <DeltaKpiCard title={`${provider} · all`} provider={provider} window={window} />
        {mediaTypes.map((m) => (
          <DeltaKpiCard key={m} title={`${provider} · ${m}`} provider={provider} mediaType={m} window={window} />
        ))}
      </div>

      <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 shadow-sm">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded text-sm font-medium uppercase ${
              tab === t ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <VolumeChart
        series={series}
        granularity={granularity}
        loading={queries.some((q) => q.isLoading)}
        error={queries.some((q) => q.isError)}
      />

      <section>
        <h2 className="text-sm uppercase tracking-wide text-slate-500 mb-2">Buckets</h2>
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-3 py-2 font-medium">Bucket (UTC)</th>
                {mediaTypes.map((m) => (
                  <th key={m} className="text-right px-3 py-2 font-medium uppercase">{m}</th>
                ))}
                <th className="text-right px-3 py-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={mediaTypes.length + 2} className="px-3 py-4 text-slate-500">No data</td></tr>
              )}
              {rows.map((r) => {
                const total = mediaTypes.reduce((sum, m) => sum + (r.values[m] ?? 0), 0);
                return (
                  <tr key={r.bucket} className="border-t border-slate-100">
                    <td className="px-3 py-2 text-slate-700">{formatBucket(r.bucket, granularity)}</td>
                    {mediaTypes.map((m) => (
                      <td key={m} className="px-3 py-2 text-right tabular-nums">
                        {r.values[m] != null ? fullNumber(r.values[m]) : '—'}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right tabular-nums font-medium">{compactNumber(total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
