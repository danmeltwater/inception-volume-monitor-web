import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import BackfillDialog from '../components/BackfillDialog';
import { Wrapper } from '../test/utils';
import { server } from '../test/server';

// A fixed "now" so preset math is deterministic.
const FIXED_NOW = new Date('2026-05-28T10:34:17Z');

beforeEach(() => {
  // Only fake Date so userEvent's setTimeout-based async still works.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(FIXED_NOW);
  // Provider list needed by the dialog.
  server.use(
    http.get('/api/v1/providers', () =>
      HttpResponse.json([
        { name: 'youtube', providerType: 'ir', sourceId: 'social:youtube', mediaTypes: ['vi', 'cm'] },
        { name: 'facebook', providerType: 'ir', sourceId: 'social:facebook', mediaTypes: ['cm', 'sc'] },
      ])
    )
  );
});

afterEach(() => {
  vi.useRealTimers();
});

function startEndInputs() {
  const start = screen.getByLabelText(/Start \(UTC\)/i) as HTMLInputElement;
  const end = screen.getByLabelText(/End \(UTC\)/i) as HTMLInputElement;
  return { start, end };
}

describe('BackfillDialog', () => {
  it('floors to the current hour and defaults to a 1d window', () => {
    render(
      <Wrapper>
        <BackfillDialog open onClose={() => {}} />
      </Wrapper>
    );
    const { start, end } = startEndInputs();
    // Now floor is 10:00 UTC; default preset 1d → start = 24h earlier.
    expect(end.value).toBe('2026-05-28T10:00');
    expect(start.value).toBe('2026-05-27T10:00');
    expect(screen.getByText(/Approx 24 hour bucket\(s\)/)).toBeInTheDocument();
  });

  it('updates start/end when a preset chip is clicked', async () => {
    const user = userEvent.setup();
    render(
      <Wrapper>
        <BackfillDialog open onClose={() => {}} />
      </Wrapper>
    );

    await user.click(screen.getByRole('button', { name: /^Last 7d$/ }));
    const { start, end } = startEndInputs();
    expect(end.value).toBe('2026-05-28T10:00');
    expect(start.value).toBe('2026-05-21T10:00');
    expect(screen.getByText(/Approx 168 hour bucket\(s\)/)).toBeInTheDocument();
  });

  it('disables submit and shows an error when the range exceeds the 2160h cap', async () => {
    const user = userEvent.setup();
    render(
      <Wrapper>
        <BackfillDialog open onClose={() => {}} />
      </Wrapper>
    );

    // Force a custom range > 90 days (2160h). 91 days = 2184h.
    const { start } = startEndInputs();
    await user.clear(start);
    await user.type(start, '2026-02-25T10:00');

    const submit = screen.getByRole('button', { name: /^Backfill$/ });
    expect(submit).toBeDisabled();
    expect(screen.getByText(/exceeds maximum 2160h/)).toBeInTheDocument();
  });

  it('submits scope params and reports the scheduled job via toast + callback', async () => {
    const user = userEvent.setup();
    const onJobScheduled = vi.fn();
    const onClose = vi.fn();
    let receivedUrl: URL | null = null;

    server.use(
      http.post('/api/v1/backfill', ({ request }) => {
        receivedUrl = new URL(request.url);
        return HttpResponse.json({
          id: 'job-123',
          from: '2026-05-27T10:00:00Z',
          to: '2026-05-28T10:00:00Z',
          provider: 'youtube',
          mediaType: 'vi',
          totalHours: 24,
          scheduledHours: 24,
          completedHours: 0,
          failedHours: 0,
          status: 'RUNNING',
          createdAt: '2026-05-28T10:34:17Z',
          updatedAt: '2026-05-28T10:34:17Z',
        });
      })
    );

    render(
      <Wrapper>
        <BackfillDialog open onClose={onClose} onJobScheduled={onJobScheduled} />
      </Wrapper>
    );

    // Wait for providers to load before selecting.
    await waitFor(() => expect(screen.getByRole('option', { name: 'youtube' })).toBeInTheDocument());

    await user.selectOptions(screen.getByLabelText(/Provider \(optional\)/i), 'youtube');
    await user.selectOptions(screen.getByLabelText(/Media type \(optional\)/i), 'vi');

    await user.click(screen.getByRole('button', { name: /^Backfill$/ }));

    await waitFor(() => expect(onJobScheduled).toHaveBeenCalledWith('job-123'));
    expect(onClose).toHaveBeenCalled();
    expect(receivedUrl).not.toBeNull();
    const url = receivedUrl as unknown as URL;
    expect(url.searchParams.get('provider')).toBe('youtube');
    expect(url.searchParams.get('mediaType')).toBe('vi');
    expect(url.searchParams.get('from')).toBe('2026-05-27T10:00:00Z');
    expect(url.searchParams.get('to')).toBe('2026-05-28T10:00:00Z');
  });
});
