import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { render, screen, within } from '@testing-library/react';
import CronPage from '../pages/CronPage';
import { Wrapper } from '../test/utils';
import { server } from '../test/server';

const generatedAt = '2026-05-29T08:00:00Z';

const cursorsPayload = {
  scheduler: {
    enabled: true,
    cron: '0 15 * * * *',
    lookbackDays: 90,
    maxHoursPerTick: 60,
  },
  generatedAt,
  cursors: [
    {
      provider: 'facebook',
      sourceId: 'social:facebook',
      mediaType: 'cm',
      lastCompletedHour: '2026-05-29T05:00:00Z',
      validatedAt: '2026-05-29T07:55:00Z',
      updatedAt: '2026-05-29T07:55:00Z',
      hoursBehindNow: 3,
    },
    {
      provider: 'instagram',
      sourceId: 'social:instagram',
      mediaType: 'sc',
      lastCompletedHour: '2026-02-28T08:00:00Z',
      validatedAt: '2026-05-29T07:55:00Z',
      updatedAt: '2026-05-29T07:55:00Z',
      hoursBehindNow: 2160,
    },
  ],
};

describe('CronPage', () => {
  it('renders scheduler config and one row per cursor sorted by lag desc', async () => {
    server.use(http.get('/api/v1/backfill/cursors', () => HttpResponse.json(cursorsPayload)));

    render(<Wrapper><CronPage /></Wrapper>);

    expect(await screen.findByText('Enabled')).toBeInTheDocument();
    expect(screen.getByText('0 15 * * * *')).toBeInTheDocument();
    expect(screen.getByText('90 d')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();

    const dataRows = (await screen.findAllByRole('row')).slice(1);
    expect(dataRows).toHaveLength(2);
    const firstCells = within(dataRows[0]).getAllByRole('cell');
    expect(firstCells[0]).toHaveTextContent('instagram');
    expect(firstCells[4]).toHaveTextContent('2160 h');
    const secondCells = within(dataRows[1]).getAllByRole('cell');
    expect(secondCells[0]).toHaveTextContent('facebook');
    expect(secondCells[4]).toHaveTextContent('3 h');
  });

  it('renders a disabled badge and empty state when scheduler is off and no cursors exist', async () => {
    server.use(http.get('/api/v1/backfill/cursors', () => HttpResponse.json({
      scheduler: { enabled: false, cron: '0 15 * * * *', lookbackDays: 90, maxHoursPerTick: 60 },
      generatedAt,
      cursors: [],
    })));

    render(<Wrapper><CronPage /></Wrapper>);

    expect(await screen.findByText('Disabled')).toBeInTheDocument();
    expect(await screen.findByText(/No cursors yet/)).toBeInTheDocument();
  });
});
