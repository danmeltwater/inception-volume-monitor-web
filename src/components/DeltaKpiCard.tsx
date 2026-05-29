import { useDelta } from '../api/hooks';
import { compactNumber, deltaColor, signedPct } from '../lib/format';

interface Props {
  title: string;
  provider?: string;
  mediaType?: string;
  window?: string;
}

export default function DeltaKpiCard({ title, provider, mediaType, window = '24h' }: Props) {
  const { data, isLoading, isError } = useDelta({ provider, mediaType, window, compareTo: 'previous' });
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
      <div className="text-xs uppercase tracking-wide text-slate-500">{title}</div>
      {isLoading && <div className="mt-2 h-10 animate-pulse bg-slate-100 rounded" />}
      {isError && <div className="mt-2 text-rose-600 text-sm">failed to load</div>}
      {data && (
        <>
          <div className="mt-1 text-3xl font-semibold tabular-nums">
            {compactNumber(data.currentTotal)}
          </div>
          <div className="mt-1 text-sm flex items-baseline gap-2">
            <span className={`font-semibold ${deltaColor(data.deltaPct)}`}>
              {signedPct(data.deltaPct)}
            </span>
            <span className="text-slate-500">
              vs {compactNumber(data.baselineTotal)} prev {window}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
