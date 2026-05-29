import { useState } from 'react';
import { useDeleteProvider, useProviders } from '../api/hooks';
import { ApiError } from '../api/client';
import type { Provider } from '../api/schemas';
import ProviderFormDialog from './ProviderFormDialog';
import { useToast } from './Toast';

export default function ProvidersTable() {
  const { data: providers = [], isLoading, isError } = useProviders();
  const del = useDeleteProvider();
  const { push } = useToast();
  const [editing, setEditing] = useState<Provider | undefined>(undefined);
  const [creating, setCreating] = useState(false);

  const onDelete = async (name: string) => {
    if (!confirm(`Delete provider "${name}"? Historical volume rows are preserved but the hourly collector will stop polling it.`)) return;
    try {
      await del.mutateAsync(name);
      push('success', `Provider ${name} deleted`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : String(err);
      push('error', `Delete failed: ${msg}`);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 p-3 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-700">Providers</h2>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="ml-auto px-3 py-1 rounded bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
        >
          New provider…
        </button>
      </div>
      {isLoading && <div className="p-4 text-sm text-slate-500">Loading…</div>}
      {isError && <div className="p-4 text-sm text-rose-600">Failed to load providers</div>}
      {!isLoading && !isError && (
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Name</th>
              <th className="text-left px-3 py-2 font-medium">Type</th>
              <th className="text-left px-3 py-2 font-medium">Source ID</th>
              <th className="text-left px-3 py-2 font-medium">Media types</th>
              <th className="text-right px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {providers.length === 0 && (
              <tr><td colSpan={5} className="px-3 py-4 text-slate-500">No providers configured</td></tr>
            )}
            {providers.map((p) => (
              <tr key={p.name} className="border-t border-slate-100">
                <td className="px-3 py-2 font-mono text-xs">{p.name}</td>
                <td className="px-3 py-2 font-mono text-xs">{p.providerType}</td>
                <td className="px-3 py-2 font-mono text-xs">{p.sourceId}</td>
                <td className="px-3 py-2 font-mono text-xs text-slate-600">{p.mediaTypes.join(', ')}</td>
                <td className="px-3 py-2 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => setEditing(p)}
                    className="text-xs px-2 py-1 rounded border border-slate-300 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={del.isPending}
                    onClick={() => onDelete(p.name)}
                    className="text-xs px-2 py-1 rounded border border-rose-300 text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <ProviderFormDialog
        open={creating}
        onClose={() => setCreating(false)}
      />
      <ProviderFormDialog
        open={!!editing}
        initial={editing}
        onClose={() => setEditing(undefined)}
      />
    </div>
  );
}
