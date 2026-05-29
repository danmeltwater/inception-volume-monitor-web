import { format, parseISO, subHours } from 'date-fns';

export function nowHourFloorUtc(): Date {
  const d = new Date();
  d.setUTCMinutes(0, 0, 0);
  return d;
}

export function toIsoHourUtc(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/:\d{2}:\d{2}Z$/, ':00:00Z');
}

export function rangeFromWindow(window: '24h' | '7d' | '30d' | '90d'): { from: string; to: string } {
  const to = nowHourFloorUtc();
  const hours =
    window === '24h' ? 24 :
    window === '7d' ? 24 * 7 :
    window === '30d' ? 24 * 30 :
    24 * 90;
  const from = subHours(to, hours);
  return { from: toIsoHourUtc(from), to: toIsoHourUtc(to) };
}

export function formatBucket(iso: string, granularity: 'hour' | 'day'): string {
  const d = parseISO(iso);
  return granularity === 'hour' ? format(d, 'MMM d HH:mm') : format(d, 'MMM d');
}
