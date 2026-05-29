export type RangeWindow = '24h' | '7d' | '30d' | '90d';

interface Props {
  value: RangeWindow;
  onChange: (v: RangeWindow) => void;
}

const OPTIONS: { v: RangeWindow; label: string }[] = [
  { v: '24h', label: '24 h' },
  { v: '7d', label: '7 d' },
  { v: '30d', label: '30 d' },
  { v: '90d', label: '90 d' },
];

export default function RangePicker({ value, onChange }: Props) {
  return (
    <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 shadow-sm">
      {OPTIONS.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(o.v)}
          className={`px-3 py-1.5 rounded text-sm font-medium ${
            value === o.v ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
