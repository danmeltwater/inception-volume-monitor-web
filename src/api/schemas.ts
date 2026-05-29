import { z } from 'zod';

export const VolumePoint = z.object({
  bucket: z.string(),
  count: z.number(),
});
export type VolumePoint = z.infer<typeof VolumePoint>;

export const VolumesResponse = z.object({
  provider: z.string().nullable(),
  source: z.string().nullable(),
  mediaType: z.string().nullable(),
  granularity: z.string(),
  points: z.array(VolumePoint),
  total: z.number(),
});
export type VolumesResponse = z.infer<typeof VolumesResponse>;

export const DeltaResponse = z.object({
  provider: z.string().nullable(),
  source: z.string().nullable(),
  mediaType: z.string().nullable(),
  window: z.string(),
  compareTo: z.string(),
  currentFrom: z.string(),
  currentTo: z.string(),
  currentTotal: z.number(),
  baselineFrom: z.string(),
  baselineTo: z.string(),
  baselineTotal: z.number(),
  deltaPct: z.number(),
});
export type DeltaResponse = z.infer<typeof DeltaResponse>;

export const TopDropRow = z.object({
  provider: z.string(),
  source: z.string().nullable(),
  mediaType: z.string(),
  currentTotal: z.number(),
  previousTotal: z.number(),
  delta: z.number(),
  deltaPct: z.number().nullable(),
});
export type TopDropRow = z.infer<typeof TopDropRow>;

export const TopDropsResponse = z.array(TopDropRow);

export const BackfillResponse = z.object({
  hoursScheduled: z.number(),
  from: z.string(),
  to: z.string(),
});
export type BackfillResponse = z.infer<typeof BackfillResponse>;

export const Provider = z.object({
  name: z.string(),
  providerType: z.string(),
  sourceId: z.string(),
  mediaTypes: z.array(z.string()),
});
export type Provider = z.infer<typeof Provider>;

export const ProvidersResponse = z.array(Provider);

export const ValidateMediaTypeResult = z.object({
  mediaType: z.string(),
  count: z.number(),
  exceedsLimit: z.boolean(),
  error: z.string().nullable(),
});
export type ValidateMediaTypeResult = z.infer<typeof ValidateMediaTypeResult>;

export const ValidateProviderResponse = z.object({
  ok: z.boolean(),
  totalCount: z.number(),
  mediaTypes: z.array(ValidateMediaTypeResult),
  rangeFrom: z.string(),
  rangeTo: z.string(),
  error: z.string().nullable(),
});
export type ValidateProviderResponse = z.infer<typeof ValidateProviderResponse>;

export const BackfillJob = z.object({
  id: z.string(),
  from: z.string(),
  to: z.string(),
  provider: z.string().nullable(),
  mediaType: z.string().nullable(),
  totalHours: z.number(),
  scheduledHours: z.number(),
  completedHours: z.number(),
  failedHours: z.number(),
  status: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type BackfillJob = z.infer<typeof BackfillJob>;

export const BackfillJobsResponse = z.array(BackfillJob);

export const SchedulerConfig = z.object({
  enabled: z.boolean(),
  cron: z.string(),
  lookbackDays: z.number(),
  maxHoursPerTick: z.number(),
});
export type SchedulerConfig = z.infer<typeof SchedulerConfig>;

export const BackfillCursor = z.object({
  provider: z.string(),
  sourceId: z.string(),
  mediaType: z.string(),
  lastCompletedHour: z.string(),
  validatedAt: z.string(),
  updatedAt: z.string(),
  hoursBehindNow: z.number(),
});
export type BackfillCursor = z.infer<typeof BackfillCursor>;

export const CursorsResponse = z.object({
  scheduler: SchedulerConfig,
  generatedAt: z.string(),
  cursors: z.array(BackfillCursor),
});
export type CursorsResponse = z.infer<typeof CursorsResponse>;

export const Health = z.object({
  status: z.string(),
});
export type Health = z.infer<typeof Health>;

export const AdminKeyStatus = z.object({
  configured: z.boolean(),
  source: z.enum(['env', 'override', 'none']),
  preview: z.string(),
  updatedAt: z.string().nullable().optional(),
});
export type AdminKeyStatus = z.infer<typeof AdminKeyStatus>;
