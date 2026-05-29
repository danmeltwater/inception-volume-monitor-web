import { useProviders } from '../api/hooks';

interface Props {
  value: string | 'all';
  onChange: (v: string | 'all') => void;
}

export default function ProviderFilterBar({ value, onChange }: Props) {
  const { data: providers = [] } = useProviders();
  const options: (string | 'all')[] = ['all', ...providers.map((p) => p.name)];
  return (
    <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 shadow-sm">
      {options.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`px-3 py-1.5 rounded text-sm font-medium capitalize ${
            value === p ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          {p}
        </button>
      ))}
    </div>
  );
}
