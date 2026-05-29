import { describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { useProviders } from '../api/hooks';
import { Wrapper } from '../test/utils';
import { server } from '../test/server';

describe('useProviders', () => {
  it('parses an array of providers into the typed schema', async () => {
    server.use(
      http.get('/api/v1/providers', () =>
        HttpResponse.json([
          { name: 'youtube', providerType: 'ir', sourceId: 'social:youtube', mediaTypes: ['vi', 'cm'] },
          { name: 'facebook', providerType: 'ir', sourceId: 'social:facebook', mediaTypes: ['cm', 'sc'] },
        ])
      )
    );

    const { result } = renderHook(() => useProviders(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toHaveLength(2);
    expect(result.current.data?.[0]).toEqual({
      name: 'youtube',
      providerType: 'ir',
      sourceId: 'social:youtube',
      mediaTypes: ['vi', 'cm'],
    });
    expect(result.current.data?.[1].mediaTypes).toEqual(['cm', 'sc']);
  });

  it('rejects malformed responses via Zod parsing', async () => {
    server.use(
      http.get('/api/v1/providers', () =>
        HttpResponse.json([{ name: 'youtube', providerType: 'ir' /* missing fields */ }])
      )
    );

    const { result } = renderHook(() => useProviders(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
