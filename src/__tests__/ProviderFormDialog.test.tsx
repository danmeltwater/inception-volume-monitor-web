import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import ProviderFormDialog from '../components/ProviderFormDialog';
import { Wrapper } from '../test/utils';
import { server } from '../test/server';

describe('ProviderFormDialog', () => {
  it('shows validation errors and keeps submit disabled until the form is valid', async () => {
    const user = userEvent.setup();
    render(
      <Wrapper>
        <ProviderFormDialog open onClose={() => {}} />
      </Wrapper>
    );

    expect(screen.getByText('New provider')).toBeInTheDocument();

    // initial state — invalid (empty name, no media types)
    const submit = screen.getByRole('button', { name: /^Create$/ });
    expect(submit).toBeDisabled();
    expect(screen.getByText(/lowercase alphanumeric\/dash\/underscore/i)).toBeInTheDocument();
    expect(screen.getByText(/add at least one media type/i)).toBeInTheDocument();

    // type an invalid name (starts with `_` — disallowed by NAME_RE)
    const nameInput = screen.getByPlaceholderText('e.g. tiktok');
    await user.type(nameInput, '_bad');
    expect(screen.getByText(/lowercase alphanumeric\/dash\/underscore/i)).toBeInTheDocument();
    expect(submit).toBeDisabled();

    // uppercase is auto-lowercased — the form should accept it
    await user.clear(nameInput);
    await user.type(nameInput, 'Instagram');
    expect(nameInput).toHaveValue('instagram');
    expect(screen.queryByText(/lowercase alphanumeric\/dash\/underscore/i)).not.toBeInTheDocument();

    // fix name
    await user.clear(nameInput);
    await user.type(nameInput, 'tiktok');
    expect(screen.queryByText(/lowercase alphanumeric\/dash\/underscore/i)).not.toBeInTheDocument();

    // sourceId
    await user.type(screen.getByPlaceholderText('e.g. social:tiktok'), 'social:tiktok');

    // add a media type
    const mediaInput = screen.getByPlaceholderText('vi, cm, sc…');
    await user.type(mediaInput, 'vi');
    await user.click(screen.getByRole('button', { name: /^Add$/ }));

    // now valid
    await waitFor(() => expect(submit).toBeEnabled());
    expect(screen.queryByText(/add at least one media type/i)).not.toBeInTheDocument();
  });

  it('POSTs the typed payload and calls onClose on success', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    let receivedBody: unknown = null;

    server.use(
      http.post('/api/v1/providers', async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json(receivedBody as Record<string, unknown>, { status: 201 });
      })
    );

    render(
      <Wrapper>
        <ProviderFormDialog open onClose={onClose} />
      </Wrapper>
    );

    await user.type(screen.getByPlaceholderText('e.g. tiktok'), 'tiktok');
    await user.type(screen.getByPlaceholderText('e.g. social:tiktok'), 'social:tiktok');
    const mediaInput = screen.getByPlaceholderText('vi, cm, sc…');
    await user.type(mediaInput, 'vi');
    await user.click(screen.getByRole('button', { name: /^Add$/ }));
    await user.type(mediaInput, 'cm');
    await user.click(screen.getByRole('button', { name: /^Add$/ }));

    await user.click(screen.getByRole('button', { name: /^Create$/ }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(receivedBody).toEqual({
      name: 'tiktok',
      providerType: 'ir',
      sourceId: 'social:tiktok',
      mediaTypes: ['vi', 'cm'],
    });
  });

  it('surfaces server errors via toast and does not close the dialog', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    server.use(
      http.post('/api/v1/providers', () =>
        HttpResponse.json({ message: 'provider already exists' }, { status: 409 })
      )
    );

    render(
      <Wrapper>
        <ProviderFormDialog open onClose={onClose} />
      </Wrapper>
    );

    await user.type(screen.getByPlaceholderText('e.g. tiktok'), 'youtube');
    await user.type(screen.getByPlaceholderText('e.g. social:tiktok'), 'social:youtube');
    await user.type(screen.getByPlaceholderText('vi, cm, sc…'), 'vi');
    await user.click(screen.getByRole('button', { name: /^Add$/ }));

    await user.click(screen.getByRole('button', { name: /^Create$/ }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/save failed.*provider already exists/i);
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('runs the Meltwater validation call and shows the per-mediaType result', async () => {
    const user = userEvent.setup();
    let receivedBody: unknown = null;

    server.use(
      http.post('/api/v1/providers/validate', async ({ request }) => {
        receivedBody = await request.json();
        return HttpResponse.json({
          ok: true,
          totalCount: 1234,
          mediaTypes: [
            { mediaType: 'sc', count: 1000, exceedsLimit: false, error: null },
            { mediaType: 'cm', count: 234, exceedsLimit: false, error: null },
          ],
          rangeFrom: '2026-05-27T15:00:00Z',
          rangeTo: '2026-05-28T15:00:00Z',
          error: null,
        });
      })
    );

    render(
      <Wrapper>
        <ProviderFormDialog open onClose={() => {}} />
      </Wrapper>
    );

    // The button is disabled until the validatable fields are valid.
    const testBtn = screen.getByRole('button', { name: /test against meltwater/i });
    expect(testBtn).toBeDisabled();

    await user.type(screen.getByPlaceholderText('e.g. tiktok'), 'instagram');
    await user.type(screen.getByPlaceholderText('e.g. social:tiktok'), 'social:instagram');
    const mediaInput = screen.getByPlaceholderText('vi, cm, sc…');
    await user.type(mediaInput, 'sc');
    await user.click(screen.getByRole('button', { name: /^Add$/ }));
    await user.type(mediaInput, 'cm');
    await user.click(screen.getByRole('button', { name: /^Add$/ }));

    await waitFor(() => expect(testBtn).toBeEnabled());
    await user.click(testBtn);

    await waitFor(() => {
      expect(screen.getByTestId('validation-result')).toHaveTextContent(/1,234 docs/);
    });
    expect(screen.getByTestId('validation-result')).toHaveTextContent(/sc: 1,000/);
    expect(screen.getByTestId('validation-result')).toHaveTextContent(/cm: 234/);
    expect(receivedBody).toEqual({
      providerType: 'ir',
      sourceId: 'social:instagram',
      mediaTypes: ['sc', 'cm'],
    });
  });

  it('warns when Meltwater returns 0 docs for every mediaType', async () => {
    const user = userEvent.setup();

    server.use(
      http.post('/api/v1/providers/validate', () =>
        HttpResponse.json({
          ok: false,
          totalCount: 0,
          mediaTypes: [{ mediaType: 'sc', count: 0, exceedsLimit: false, error: null }],
          rangeFrom: '2026-05-27T15:00:00Z',
          rangeTo: '2026-05-28T15:00:00Z',
          error: null,
        })
      )
    );

    render(
      <Wrapper>
        <ProviderFormDialog open onClose={() => {}} />
      </Wrapper>
    );

    await user.type(screen.getByPlaceholderText('e.g. tiktok'), 'instagram');
    await user.type(screen.getByPlaceholderText('e.g. social:tiktok'), 'instagram');
    await user.type(screen.getByPlaceholderText('vi, cm, sc…'), 'sc');
    await user.click(screen.getByRole('button', { name: /^Add$/ }));

    await user.click(screen.getByRole('button', { name: /test against meltwater/i }));

    await waitFor(() => {
      expect(screen.getByTestId('validation-result')).toHaveTextContent(/0 docs/i);
    });
    expect(screen.getByTestId('validation-result')).toHaveTextContent(/check provider type/i);
  });

  it('clears a stale validation result when a validatable field changes', async () => {
    const user = userEvent.setup();

    server.use(
      http.post('/api/v1/providers/validate', () =>
        HttpResponse.json({
          ok: true,
          totalCount: 99,
          mediaTypes: [{ mediaType: 'sc', count: 99, exceedsLimit: false, error: null }],
          rangeFrom: '2026-05-27T15:00:00Z',
          rangeTo: '2026-05-28T15:00:00Z',
          error: null,
        })
      )
    );

    render(
      <Wrapper>
        <ProviderFormDialog open onClose={() => {}} />
      </Wrapper>
    );

    await user.type(screen.getByPlaceholderText('e.g. tiktok'), 'instagram');
    await user.type(screen.getByPlaceholderText('e.g. social:tiktok'), 'social:instagram');
    await user.type(screen.getByPlaceholderText('vi, cm, sc…'), 'sc');
    await user.click(screen.getByRole('button', { name: /^Add$/ }));

    await user.click(screen.getByRole('button', { name: /test against meltwater/i }));
    await waitFor(() => expect(screen.getByTestId('validation-result')).toBeInTheDocument());

    // Mutate source ID — the previous result is now stale and must disappear.
    await user.type(screen.getByPlaceholderText('e.g. social:tiktok'), 'x');
    expect(screen.queryByTestId('validation-result')).not.toBeInTheDocument();
  });
});
