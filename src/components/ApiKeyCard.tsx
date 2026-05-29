import { useState } from 'react';
import {
  useAdminKeyStatus,
  useClearAdminKey,
  useSetAdminKey,
} from '../api/hooks';
import { ApiError } from '../api/client';

/**
 * Card that lets an operator inspect, set, or clear the Meltwater API key at
 * runtime. The override is stored plaintext in the postgres `app_setting` table
 * and applied by the resolver on the next scheduler tick.
 */
export default function ApiKeyCard() {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);

  const status = useAdminKeyStatus();
  const setKey = useSetAdminKey();
  const clearKey = useClearAdminKey();

  function describeError(err: unknown): string {
    if (err instanceof ApiError) {
      if (err.status === 400) return err.message || 'Bad request';
      return err.message || `HTTP ${err.status}`;
    }
    return err instanceof Error ? err.message : 'Unknown error';
  }

  async function onSave() {
    setFeedback(null);
    try {
      await setKey.mutateAsync(apiKey.trim());
      setApiKey('');
      setFeedback({ kind: 'ok', msg: 'API key saved. Schedulers will pick it up on the next tick.' });
    } catch (e) {
      setFeedback({ kind: 'err', msg: describeError(e) });
    }
  }

  async function onClear() {
    setFeedback(null);
    if (!confirm('Clear the override and fall back to MELTWATER_API_KEY env? Live collection will stop if env is unset.')) return;
    try {
      await clearKey.mutateAsync();
      setFeedback({ kind: 'ok', msg: 'Override cleared. Falling back to env-injected key.' });
    } catch (e) {
      setFeedback({ kind: 'err', msg: describeError(e) });
    }
  }

  const data = status.data;
  const sourceBadge = (() => {
    if (!data) return null;
    const map: Record<string, string> = {
      env: 'bg-slate-100 text-slate-700',
      override: 'bg-indigo-100 text-indigo-700',
      none: 'bg-rose-100 text-rose-700',
    };
    return (
      <span className={`px-2 py-0.5 rounded text-xs font-medium ${map[data.source] ?? ''}`}>
        {data.source}
      </span>
    );
  })();

  return (
    <section className="bg-white rounded-lg border border-slate-200 shadow-sm">
      <header className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
        <h2 className="text-sm font-semibold text-slate-900">Meltwater API key</h2>
        {data?.configured ? (
          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-xs font-medium">
            configured
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-xs font-medium">
            not configured
          </span>
        )}
        {sourceBadge}
        <span className="ml-auto text-xs text-slate-500 font-mono">{data?.preview ?? '—'}</span>
      </header>

      <div className="p-4 space-y-4">
        <div className="text-xs bg-amber-50 text-amber-900 border border-amber-200 rounded px-3 py-2">
          <b>Caveat:</b> the override is stored as <em>plaintext</em> in the postgres
          <code className="mx-1">app_setting</code> table. Fine for local dev — use a
          secret manager for production.
        </div>

        {status.isError && (
          <div className="text-sm text-rose-600">
            Status: {describeError(status.error)}
          </div>
        )}
        {data?.updatedAt && (
          <div className="text-xs text-slate-500">
            Override last set: <span className="font-mono">{data.updatedAt}</span>
          </div>
        )}

        <label className="block">
          <span className="block text-xs font-medium text-slate-700 mb-1">New API key</span>
          <div className="flex gap-2">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste a real Meltwater API key"
              className="flex-1 font-mono text-sm border border-slate-300 rounded px-3 py-1.5"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="px-2 py-1 rounded border border-slate-300 text-xs text-slate-600 hover:bg-slate-50"
            >
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
        </label>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onSave}
            disabled={!apiKey.trim() || setKey.isPending}
            className="px-3 py-1.5 rounded bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {setKey.isPending ? 'Saving…' : 'Save key'}
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={data?.source !== 'override' || clearKey.isPending}
            className="px-3 py-1.5 rounded border border-rose-300 text-rose-700 text-sm font-medium hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {clearKey.isPending ? 'Clearing…' : 'Clear override'}
          </button>
          <button
            type="button"
            onClick={() => status.refetch()}
            className="ml-auto px-3 py-1.5 rounded border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {feedback && (
          <div
            className={`text-sm rounded px-3 py-2 ${
              feedback.kind === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {feedback.msg}
          </div>
        )}
      </div>
    </section>
  );
}
