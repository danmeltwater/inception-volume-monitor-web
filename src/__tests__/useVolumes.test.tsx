import { describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { useVolumes } from '../api/hooks';
import { Wrapper } from '../test/utils';
import { server } from '../test/server';

describe('useVolumes', () => {
  it('parses the API response into the typed schema and forwards query params', async () => {
    let received: URL | null = null;
    server.use(
      http.get('/api/v1/volumes', ({ request }) => {
        received = new URL(request.url);
        return HttpResponse.json({
          provider: 'youtube',
          source: null,
          mediaType: 'cm',
          granularity: 'hour',
          total: 5,
          points: [
            { bucket: '2026-05-28T08:00:00Z', count: 2 },
            { bucket: '2026-05-28T09:00:00Z', count: 3 },
          ],
        });
      })
    );

    const { result } = renderHook(
      () =>
        useVolumes({
          provider: 'youtube',
          mediaType: 'cm',
          from: '2026-05-28T00:00:00Z',
          to: '2026-05-28T10:00:00Z',
          granularity: 'hour',
        }),
      { wrapper: Wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.total).toBe(5);
    expect(result.current.data?.points).toHaveLength(2);
    expect(result.current.data?.points[1]).toEqual({ bucket: '2026-05-28T09:00:00Z', count: 3 });

    expect(received).not.toBeNull();
    const url = received as unknown as URL;
    expect(url.searchParams.get('provider')).toBe('youtube');
    expect(url.searchParams.get('mediaType')).toBe('cm');
    expect(url.searchParams.get('granularity')).toBe('hour');
    expect(url.searchParams.get('from')).toBe('2026-05-28T00:00:00Z');
    expect(url.searchParams.get('to')).toBe('2026-05-28T10:00:00Z');
  });

  it('rejects malformed responses via Zod parsing', async () => {
    server.use(
      http.get('/api/v1/volumes', () =>
        HttpResponse.json({ provider: 'youtube', points: 'not-an-array' })
      )
    );

    const { result } = renderHook(
      () =>
        useVolumes({
          from: '2026-05-28T00:00:00Z',
          to: '2026-05-28T10:00:00Z',
          granularity: 'hour',
        }),
      { wrapper: Wrapper }
    );

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
