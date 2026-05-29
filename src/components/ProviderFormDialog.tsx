import { useEffect, useState } from 'react';
import type { Provider } from '../api/schemas';
import type { ValidateProviderResponse } from '../api/schemas';
import { useCreateProvider, useUpdateProvider, useValidateProvider } from '../api/hooks';
import { ApiError } from '../api/client';
import { useToast } from './Toast';

interface Props {
  open: boolean;
  initial?: Provider;
  onClose: () => void;
}

const EMPTY: Provider = {
  name: '',
  providerType: 'ir',
  sourceId: '',
  mediaTypes: [],
};

const NAME_RE = /^[a-z0-9][a-z0-9_-]{1,30}$/;
const TYPE_RE = /^[a-z][a-z0-9_]{0,30}$/;
const MEDIA_RE = /^[a-z]{1,8}$/;

export default function ProviderFormDialog({ open, initial, onClose }: Props) {
  const [draft, setDraft] = useState<Provider>(initial ?? EMPTY);
  const [mediaInput, setMediaInput] = useState('');
  const [validation, setValidation] = useState<ValidateProviderResponse | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const create = useCreateProvider();
  const update = useUpdateProvider();
  const validate = useValidateProvider();
  const { push } = useToast();
  const isEdit = !!initial;

  useEffect(() => {
    setDraft(initial ?? EMPTY);
    setMediaInput('');
    setValidation(null);
    setValidationError(null);
  }, [initial, open]);

  // Any change to the validatable fields invalidates the previous test result.
  useEffect(() => {
    setValidation(null);
    setValidationError(null);
  }, [draft.providerType, draft.sourceId, draft.mediaTypes.join(',')]);

  if (!open) return null;

  const errors = (() => {
    const out: Record<string, string> = {};
    if (!NAME_RE.test(draft.name)) out.name = 'lowercase alphanumeric/dash/underscore, 2-31 chars';
    if (!TYPE_RE.test(draft.providerType)) out.providerType = 'lowercase alphanumeric, starts with letter';
    if (!draft.sourceId.trim()) out.sourceId = 'required';
    if (draft.mediaTypes.length === 0) out.mediaTypes = 'add at least one media type';
    if (draft.mediaTypes.some((m) => !MEDIA_RE.test(m))) out.mediaTypes = 'media types must be lowercase 1-8 letter codes';
    return out;
  })();
  const hasError = Object.keys(errors).length > 0;
  const pending = create.isPending || update.isPending;

  const addMedia = () => {
    const v = mediaInput.trim().toLowerCase();
    if (!v || draft.mediaTypes.includes(v)) { setMediaInput(''); return; }
    setDraft({ ...draft, mediaTypes: [...draft.mediaTypes, v] });
    setMediaInput('');
  };

  const removeMedia = (m: string) => {
    setDraft({ ...draft, mediaTypes: draft.mediaTypes.filter((x) => x !== m) });
  };

  // Validation-relevant subset of the form. Name is not used because the
  // backend does not consult it for the Meltwater call.
  const canTest =
    !errors.providerType && !errors.sourceId && !errors.mediaTypes &&
    draft.providerType.trim() !== '' && draft.sourceId.trim() !== '' &&
    draft.mediaTypes.length > 0;

  const runValidation = async () => {
    setValidation(null);
    setValidationError(null);
    try {
      const res = await validate.mutateAsync({
        providerType: draft.providerType,
        sourceId: draft.sourceId,
        mediaTypes: draft.mediaTypes,
      });
      setValidation(res);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : String(err);
      setValidationError(msg);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasError) return;
    try {
      if (isEdit) {
        await update.mutateAsync(draft);
        push('success', `Provider ${draft.name} updated`);
      } else {
        await create.mutateAsync(draft);
        push('success', `Provider ${draft.name} created`);
      }
      onClose();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : String(err);
      push('error', `Save failed: ${msg}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40" onClick={onClose}>
      <div
        className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-slate-900">
          {isEdit ? `Edit provider · ${initial?.name}` : 'New provider'}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Configures a (provider, sourceId, mediaTypes) tuple that the hourly collector polls.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-slate-500">Name</span>
            <input
              type="text"
              value={draft.name}
              disabled={isEdit}
              onChange={(e) => setDraft({ ...draft, name: e.target.value.toLowerCase() })}
              className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 text-sm font-mono disabled:bg-slate-100"
              placeholder="e.g. tiktok"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              inputMode="text"
            />
            {!isEdit && (
              <p className="text-xs text-slate-500 mt-1">
                Lowercase letters, digits, <code>-</code> and <code>_</code>. 2–31 chars. Uppercase is auto-lowercased.
              </p>
            )}
            {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
          </label>

          <label className="block">
            <span className="text-xs uppercase tracking-wide text-slate-500">Provider type</span>
            <input
              type="text"
              value={draft.providerType}
              onChange={(e) => setDraft({ ...draft, providerType: e.target.value.toLowerCase() })}
              className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 text-sm font-mono"
              placeholder="ir"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            {errors.providerType && <p className="text-xs text-rose-600 mt-1">{errors.providerType}</p>}
            <p className="text-xs text-slate-500 mt-1">
              Only <code>ir</code> (Meltwater) has an implemented client today. Other types will return 0 until a client is added.
            </p>
          </label>

          <label className="block">
            <span className="text-xs uppercase tracking-wide text-slate-500">Source ID</span>
            <input
              type="text"
              value={draft.sourceId}
              onChange={(e) => setDraft({ ...draft, sourceId: e.target.value })}
              className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 text-sm font-mono"
              placeholder="e.g. social:tiktok"
            />
            {errors.sourceId && <p className="text-xs text-rose-600 mt-1">{errors.sourceId}</p>}
          </label>

          <div>
            <span className="text-xs uppercase tracking-wide text-slate-500">Media types</span>
            <div className="mt-1 flex flex-wrap gap-1 mb-2">
              {draft.mediaTypes.map((m) => (
                <span key={m} className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-xs font-mono px-2 py-0.5 rounded">
                  {m}
                  <button type="button" onClick={() => removeMedia(m)} className="text-slate-500 hover:text-rose-600" aria-label={`remove ${m}`}>×</button>
                </span>
              ))}
              {draft.mediaTypes.length === 0 && <span className="text-xs text-slate-400">none</span>}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={mediaInput}
                onChange={(e) => setMediaInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMedia(); } }}
                className="flex-1 border border-slate-300 rounded px-2 py-1.5 text-sm font-mono"
                placeholder="vi, cm, sc…"
              />
              <button type="button" onClick={addMedia} className="px-3 py-1.5 rounded border border-slate-300 text-sm hover:bg-slate-50">
                Add
              </button>
            </div>
            {errors.mediaTypes && <p className="text-xs text-rose-600 mt-1">{errors.mediaTypes}</p>}
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={runValidation}
                disabled={!canTest || validate.isPending}
                className="px-3 py-1.5 rounded border border-slate-300 text-sm hover:bg-slate-50 disabled:opacity-50"
                title="Calls Meltwater for the last 24 h with these values. Does not save."
              >
                {validate.isPending ? 'Testing…' : 'Test against Meltwater'}
              </button>
              <p className="text-xs text-slate-500">
                Counts docs in the last 24 h. No data written.
              </p>
            </div>

            {validationError && (
              <div
                role="alert"
                className="text-xs rounded border border-rose-200 bg-rose-50 text-rose-800 px-2 py-1.5"
              >
                Test failed: {validationError}
              </div>
            )}

            {validation && (
              <div
                role="status"
                aria-live="polite"
                data-testid="validation-result"
                className={`text-xs rounded border px-2 py-1.5 ${
                  validation.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <div className="font-medium">
                  {validation.ok
                    ? `✓ Meltwater returned data (${validation.totalCount.toLocaleString()} docs in last 24 h)`
                    : '⚠ Meltwater returned 0 docs — check provider type / source ID / media types'}
                </div>
                <ul className="mt-1 space-y-0.5 font-mono">
                  {validation.mediaTypes.map((m) => (
                    <li key={m.mediaType}>
                      {m.mediaType}: {m.error
                        ? <span className="text-rose-700">error — {m.error}</span>
                        : m.exceedsLimit
                          ? '> bucket limit (lots of data — good)'
                          : m.count.toLocaleString()}
                    </li>
                  ))}
                </ul>
                {validation.error && (
                  <div className="mt-1 text-rose-700">{validation.error}</div>
                )}
              </div>
            )}
          </div>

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
              disabled={hasError || pending}
              className="px-3 py-1.5 rounded bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
            >
              {pending ? 'Saving…' : isEdit ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
