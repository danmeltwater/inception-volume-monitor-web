import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import DeltaKpiCard from '../components/DeltaKpiCard';
import { Wrapper } from '../test/utils';
import { server } from '../test/server';

describe('DeltaKpiCard', () => {
  it('renders compact totals and signed delta percentage from the API', async () => {
    render(
      <Wrapper>
        <DeltaKpiCard title="YouTube" provider="youtube" window="24h" />
      </Wrapper>
    );

    expect(screen.getByText('YouTube')).toBeInTheDocument();
    expect(await screen.findByText('1.5M')).toBeInTheDocument();
    expect(screen.getByText('+50.0%')).toBeInTheDocument();
    expect(screen.getByText(/vs 1M prev 24h/)).toBeInTheDocument();
  });

  it('shows a failure state when the API errors', async () => {
    server.use(
      http.get('/api/v1/volumes/delta', () => HttpResponse.json({ error: 'boom' }, { status: 500 }))
    );

    render(
      <Wrapper>
        <DeltaKpiCard title="YouTube" provider="youtube" window="24h" />
      </Wrapper>
    );

    await waitFor(() => expect(screen.getByText(/failed to load/i)).toBeInTheDocument());
  });
});
