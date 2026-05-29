import { useHealth } from '../api/hooks';

export default function HealthBadge() {
  const { data, isLoading, isError } = useHealth();
  const status = isError ? 'DOWN' : isLoading ? '…' : data?.status ?? 'UNKNOWN';
  const ok = status === 'UP';
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-semibold px-2.5 py-1 rounded-full ${
        ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
      }`}
      title="GET /actuator/health"
    >
      <span className={`h-2 w-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-rose-500'}`} />
      {status}
    </span>
  );
}
