import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const defaultDelta = {
  provider: 'youtube',
  source: null,
  mediaType: null,
  window: '24h',
  compareTo: 'previous',
  currentFrom: '2026-05-27T09:00:00Z',
  currentTo: '2026-05-28T09:00:00Z',
  currentTotal: 1_500_000,
  baselineFrom: '2026-05-26T09:00:00Z',
  baselineTo: '2026-05-27T09:00:00Z',
  baselineTotal: 1_000_000,
  deltaPct: 0.5,
};

export const defaultTopDrops = [
  {
    provider: 'facebook',
    source: 'page',
    mediaType: 'cm',
    currentTotal: 100,
    previousTotal: 200,
    delta: -100,
    deltaPct: -0.5,
  },
  {
    provider: 'youtube',
    source: null,
    mediaType: 'vi',
    currentTotal: 50,
    previousTotal: 400,
    delta: -350,
    deltaPct: -0.875,
  },
  {
    provider: 'instagram',
    source: 'social:instagram',
    mediaType: 'cm',
    currentTotal: 42,
    previousTotal: 0,
    delta: 42,
    deltaPct: null,
  },
];

export const defaultVolumes = {
  provider: 'youtube',
  source: null,
  mediaType: 'cm',
  granularity: 'hour',
  total: 30,
  points: [
    { bucket: '2026-05-28T08:00:00Z', count: 10 },
    { bucket: '2026-05-28T09:00:00Z', count: 20 },
  ],
};

export const handlers = [
  http.get('/api/v1/volumes/delta', () => HttpResponse.json(defaultDelta)),
  http.get('/api/v1/volumes/top-drops', () => HttpResponse.json(defaultTopDrops)),
  http.get('/api/v1/volumes', () => HttpResponse.json(defaultVolumes)),
  http.get('/actuator/health', () => HttpResponse.json({ status: 'UP' })),
];

export const server = setupServer(...handlers);
