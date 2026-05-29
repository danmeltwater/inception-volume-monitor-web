import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { compactNumber } from '../lib/format';
import { formatBucket } from '../lib/time';
import type { VolumePoint } from '../api/schemas';

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  points: VolumePoint[];
}

interface Props {
  series: ChartSeries[];
  granularity: 'hour' | 'day';
  height?: number;
  loading?: boolean;
  error?: boolean;
}

interface Row {
  bucket: string;
  [seriesKey: string]: number | string;
}

export default function VolumeChart({ series, granularity, height = 320, loading, error }: Props) {
  const buckets = new Map<string, Row>();
  for (const s of series) {
    for (const p of s.points) {
      const row = buckets.get(p.bucket) ?? { bucket: p.bucket };
      row[s.key] = p.count;
      buckets.set(p.bucket, row);
    }
  }
  const rows = Array.from(buckets.values()).sort((a, b) => a.bucket.localeCompare(b.bucket));

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
      {loading && <div className="text-sm text-slate-500 pb-2">Loading…</div>}
      {error && <div className="text-sm text-rose-600 pb-2">Failed to load chart</div>}
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="bucket"
            tickFormatter={(v) => formatBucket(String(v), granularity)}
            tick={{ fontSize: 12 }}
            minTickGap={24}
          />
          <YAxis tickFormatter={(v) => compactNumber(Number(v))} tick={{ fontSize: 12 }} width={56} />
          <Tooltip
            formatter={(v: number) => compactNumber(v)}
            labelFormatter={(v) => formatBucket(String(v), granularity)}
          />
          <Legend />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
