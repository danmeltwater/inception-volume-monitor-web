import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ApiKeyCard from '../components/ApiKeyCard';
import { Wrapper } from '../test/utils';
import { server } from '../test/server';

const PATH = '/api/v1/admin/meltwater-key';

describe('ApiKeyCard', () => {
  it('shows "not configured" when env blank and no override', async () => {
    server.use(
      http.get(PATH, () =>
        HttpResponse.json({ configured: false, source: 'none', preview: '—', updatedAt: null }),
      ),
    );

    render(<ApiKeyCard />, { wrapper: Wrapper });

    expect(await screen.findByText(/not configured/i)).toBeInTheDocument();
  });

  it('saves a new key via PUT and reflects the new status', async () => {
    let calls = 0;
    server.use(
      http.get(PATH, () => {
        calls++;
        if (calls === 1) {
          return HttpResponse.json({
            configured: false, source: 'none', preview: '—', updatedAt: null,
          });
        }
        return HttpResponse.json({
          configured: true, source: 'override', preview: 'real…y',
          updatedAt: '2026-05-29T12:00:00Z',
        });
      }),
      http.put(PATH, async ({ request }) => {
        const body = (await request.json()) as { apiKey?: string };
        expect(body.apiKey).toBe('real-key');
        return HttpResponse.json({
          configured: true, source: 'override', preview: 'real…y',
          updatedAt: '2026-05-29T12:00:00Z',
        });
      }),
    );

    render(<ApiKeyCard />, { wrapper: Wrapper });
    await screen.findByText(/not configured/i);

    const input = screen.getByPlaceholderText(/paste a real meltwater api key/i);
    await userEvent.type(input, 'real-key');
    await userEvent.click(screen.getByRole('button', { name: /save key/i }));

    await waitFor(() => {
      expect(screen.getByText(/api key saved/i)).toBeInTheDocument();
    });
    expect(await screen.findByText(/configured/i)).toBeInTheDocument();
  });

  it('PUT placeholder rejected → shows 400 error', async () => {
    server.use(
      http.get(PATH, () =>
        HttpResponse.json({ configured: false, source: 'none', preview: '—', updatedAt: null }),
      ),
      http.put(PATH, () =>
        HttpResponse.json({ error: 'apiKey matches a placeholder prefix — refusing to persist' }, { status: 400 }),
      ),
    );

    render(<ApiKeyCard />, { wrapper: Wrapper });
    await screen.findByText(/not configured/i);

    await userEvent.type(screen.getByPlaceholderText(/paste a real meltwater api key/i), 'dummy-foo');
    await userEvent.click(screen.getByRole('button', { name: /save key/i }));

    expect(await screen.findByText(/placeholder prefix/i)).toBeInTheDocument();
  });
});
