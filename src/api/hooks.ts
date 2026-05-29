import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDelete, apiGet, apiGetText, apiPost, apiPut } from './client';
import {
  BackfillJob,
  BackfillJobsResponse,
  CursorsResponse,
  DeltaResponse,
  Health,
  Provider,
  ProvidersResponse,
  TopDropsResponse,
  ValidateProviderResponse,
  VolumesResponse,
} from './schemas';

export interface VolumesParams {
  provider?: string;
  source?: string;
  mediaType?: string;
  from: string;
  to: string;
  granularity: 'hour' | 'day';
}

function qs(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') sp.append(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export function useVolumes(p: VolumesParams) {
  return useQuery({
    queryKey: ['volumes', p],
    queryFn: async () => VolumesResponse.parse(await apiGet(`/api/v1/volumes${qs({ ...p })}`)),
  });
}

export interface DeltaParams {
  provider?: string;
  source?: string;
  mediaType?: string;
  window: string;
  compareTo: 'previous' | 'sameLastWeek';
}

export function useDelta(p: DeltaParams) {
  return useQuery({
    queryKey: ['delta', p],
    queryFn: async () => DeltaResponse.parse(await apiGet(`/api/v1/volumes/delta${qs({ ...p })}`)),
  });
}

export interface TopDropsParams {
  window: string;
  limit: number;
}

export function useTopDrops(p: TopDropsParams) {
  return useQuery({
    queryKey: ['top-drops', p],
    queryFn: async () =>
      TopDropsResponse.parse(await apiGet(`/api/v1/volumes/top-drops${qs({ window: p.window, limit: String(p.limit) })}`)),
  });
}

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: async () => Health.parse(await apiGet('/actuator/health')),
    refetchInterval: 30_000,
    staleTime: 0,
  });
}

export interface BackfillTrigger {
  from: string;
  to: string;
  provider?: string;
  mediaType?: string;
}

export function useBackfill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: BackfillTrigger) =>
      BackfillJob.parse(await apiPost(`/api/v1/backfill${qs({ ...p })}`)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['volumes'] });
      qc.invalidateQueries({ queryKey: ['delta'] });
      qc.invalidateQueries({ queryKey: ['top-drops'] });
      qc.invalidateQueries({ queryKey: ['backfill-jobs'] });
    },
  });
}

export function useBackfillJobs(refetchMs: number | false = 5000) {
  return useQuery({
    queryKey: ['backfill-jobs'],
    queryFn: async () => BackfillJobsResponse.parse(await apiGet('/api/v1/backfill/jobs')),
    refetchInterval: refetchMs,
  });
}

export function useBackfillJob(id: string | undefined, refetchMs: number | false = 2000) {
  return useQuery({
    queryKey: ['backfill-job', id],
    enabled: !!id,
    queryFn: async () => BackfillJob.parse(await apiGet(`/api/v1/backfill/jobs/${id}`)),
    refetchInterval: refetchMs,
  });
}

export function useBackfillCursors(refetchMs: number | false = 15_000) {
  return useQuery({
    queryKey: ['backfill-cursors'],
    queryFn: async () => CursorsResponse.parse(await apiGet('/api/v1/backfill/cursors')),
    refetchInterval: refetchMs,
  });
}

export function useProviders() {
  return useQuery({
    queryKey: ['providers'],
    queryFn: async () => ProvidersResponse.parse(await apiGet('/api/v1/providers')),
    staleTime: 60_000,
  });
}

export function useCreateProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: Provider) => Provider.parse(await apiPost('/api/v1/providers', p)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['providers'] }),
  });
}

export function useUpdateProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: Provider) =>
      Provider.parse(await apiPut(`/api/v1/providers/${encodeURIComponent(p.name)}`, p)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['providers'] }),
  });
}

export function useDeleteProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => apiDelete(`/api/v1/providers/${encodeURIComponent(name)}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['providers'] }),
  });
}

export interface ValidateProviderInput {
  providerType: string;
  sourceId: string;
  mediaTypes: string[];
}

export function useValidateProvider() {
  return useMutation({
    mutationFn: async (p: ValidateProviderInput) =>
      ValidateProviderResponse.parse(await apiPost('/api/v1/providers/validate', p)),
  });
}

export function usePrometheus() {
  return useQuery({
    queryKey: ['prometheus'],
    queryFn: () => apiGetText('/actuator/prometheus'),
    refetchInterval: 30_000,
  });
}

// ----- Admin: Meltwater API key -----

import { AdminKeyStatus } from './schemas';
import { ApiError } from './client';

const ADMIN_KEY_PATH = '/api/v1/admin/meltwater-key';
const BASE = import.meta.env.VITE_API_BASE ?? '';

async function adminFetch(method: 'GET' | 'PUT' | 'DELETE', body?: unknown) {
  const res = await fetch(`${BASE}${ADMIN_KEY_PATH}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let errBody: unknown;
    try { errBody = await res.json(); } catch { /* non-json */ }
    const msg = (errBody && typeof errBody === 'object' && 'error' in errBody)
      ? String((errBody as { error: unknown }).error)
      : `${res.status} ${res.statusText}`;
    throw new ApiError(res.status, msg, errBody);
  }
  return res.json();
}

export function useAdminKeyStatus() {
  return useQuery({
    queryKey: ['admin', 'meltwater-key'],
    queryFn: async () => AdminKeyStatus.parse(await adminFetch('GET')),
    retry: false,
    refetchInterval: 30_000,
  });
}

export function useSetAdminKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (apiKey: string) =>
      AdminKeyStatus.parse(await adminFetch('PUT', { apiKey })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'meltwater-key'] }),
  });
}

export function useClearAdminKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => AdminKeyStatus.parse(await adminFetch('DELETE')),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'meltwater-key'] }),
  });
}
