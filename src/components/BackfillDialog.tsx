import { useEffect, useMemo, useState } from 'react';
import { useBackfill, useProviders } from '../api/hooks';
import { nowHourFloorUtc, toIsoHourUtc } from '../lib/time';
import { subHours } from 'date-fns';
import { useToast } from './Toast';

interface Props {
  open: boolean;
  onClose: () => void;
  onJobScheduled?: (jobId: string) => void;
}

type Preset = '1d' | '7d' | '30d' | '90d' | 'custom';
const PRESET_HOURS: Record<Exclude<Preset, 'custom'>, number> = {
  '1d': 24,
  '7d': 24 * 7,
  '30d': 24 * 30,
  '90d': 24 * 90,
};

// Format a Date as a value suitable for <input type="datetime-local"> in UTC.
function toDatetimeLocalUtc(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

function fromDatetimeLocalUtc(s: string): Date | null {
  if (!s) return null;
  // Interpret the naked datetime-local string as UTC by appending Z.
  const d = new Date(`${s}:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

const MAX_HOURS_DEFAULT = 2160;

export default function BackfillDialog({ open, onClose, onJobScheduled }: Props) {
  const { data: providers = [] } = useProviders();
  const mut = useBackfill();
  const { push } = useToast();

  const [preset, setPreset] = useState<Preset>('1d');
  const [start, setStart] = useState<string>(() => toDatetimeLocalUtc(subHours(nowHourFloorUtc(), 24)));
  const [end, setEnd] = useState<string>(() => toDatetimeLocalUtc(nowHourFloorUtc()));
  const [provider, setProvider] = useState<string>('');
  const [mediaType, setMediaType] = useState<string>('');

  useEffect(() => {
    if (preset === 'custom') return;
    const to = nowHourFloorUtc();
    const from = subHours(to, PRESET_HOURS[preset]);
    setStart(toDatetimeLocalUtc(from));
    setEnd(toDatetimeLocalUtc(to));
  }, [preset]);

  const startDate = fromDatetimeLocalUtc(start);
  const endDate = fromDatetimeLocalUtc(end);
  const hours = startDate && endDate
    ? Math.floor((endDate.getTime() - startDate.getTime()) / 3_600_000)
    : 0;

  const availableMediaTypes = useMemo(() => {
    if (!provider) return [];
    return providers.find((p) => p.name === provider)?.mediaTypes ?? [];
  }, [provider, providers]);

  // Reset mediaType when provider changes if it's no longer valid
  useEffect(() => {
    if (mediaType && !availableMediaTypes.includes(mediaType)) setMediaType('');
  }, [provider, availableMediaTypes, mediaType]);

  if (!open) return null;

  const error = (() => {
    if (!startDate || !endDate) return 'Invalid start/end';
    if (endDate <= startDate) return 'End must be after start';
    if (hours > MAX_HOURS_DEFAULT) return `Range ${hours}h exceeds maximum ${MAX_HOURS_DEFAULT}h (${MAX_HOURS_DEFAULT / 24} days)`;
    if (endDate > new Date()) return 'End is in the future';
    return null;
  })();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (error || !startDate || !endDate) return;
    mut.mutate(
      {
        from: toIsoHourUtc(startDate),
        to: toIsoHourUtc(endDate),
        provider: provider || undefined,
        mediaType: mediaType || undefined,
      },
      {
        onSuccess: (job) => {
          push('success', `Backfill scheduled — ${job.totalHours} unit(s) over ${hours}h`);
          onJobScheduled?.(job.id);
          onClose();
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40" onClick={onClose}>
      <div
        className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-slate-900">Trigger backfill</h2>
        <p className="text-sm text-slate-500 mt-1">
          Schedules hourly collection over the chosen UTC range. Pick a preset or set start/end manually.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div>
            <span className="text-xs uppercase tracking-wide text-slate-500">Range</span>
            <div className="mt-1 inline-flex flex-wrap rounded-md border border-slate-200 bg-white p-0.5 shadow-sm">
              {(['1d', '7d', '30d', '90d', 'custom'] as Preset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`px-3 py-1.5 rounded text-sm font-medium ${
                    preset === p ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {p === 'custom' ? 'Custom' : `Last ${p}`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-slate-500">Start (UTC)</span>
              <input
                type="datetime-local"
                value={start}
                onChange={(e) => { setStart(e.target.value); setPreset('custom'); }}
                className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 text-sm font-mono"
              />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-slate-500">End (UTC)</span>
              <input
                type="datetime-local"
                value={end}
                onChange={(e) => { setEnd(e.target.value); setPreset('custom'); }}
                className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 text-sm font-mono"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-slate-500">Provider (optional)</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
              >
                <option value="">All providers</option>
                {providers.map((p) => (
                  <option key={p.name} value={p.name}>{p.name}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-slate-500">Media type (optional)</span>
              <select
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value)}
                disabled={!provider}
                className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 text-sm disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">All media types</option>
                {availableMediaTypes.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="text-xs text-slate-500">
            Approx {hours} hour bucket(s){' '}
            {hours > 0 && `(${(hours / 24).toFixed(1)} days)`}.
          </div>

          {error && (
            <div className="rounded-md bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-800">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded border border-slate-300 text-sm text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mut.isPending || !!error}
              className="px-3 py-1.5 rounded bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
            >
              {mut.isPending ? 'Scheduling…' : 'Backfill'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
