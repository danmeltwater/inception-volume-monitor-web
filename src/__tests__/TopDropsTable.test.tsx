import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TopDropsTable from '../components/TopDropsTable';
import { Wrapper } from '../test/utils';

describe('TopDropsTable', () => {
  it('renders rows with formatted current/previous/delta values', async () => {
    render(
      <Wrapper>
        <TopDropsTable window="24h" limit={10} />
      </Wrapper>
    );

    const facebook = await screen.findByText('facebook');
    const row = facebook.closest('tr')!;
    const cells = within(row).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('facebook');
    expect(cells[1]).toHaveTextContent('page');
    expect(cells[2]).toHaveTextContent('cm');
    expect(cells[3]).toHaveTextContent('100');
    expect(cells[4]).toHaveTextContent('200');
    expect(cells[6]).toHaveTextContent('-50.0%');
  });

  it('sorts by delta % descending on first click and ascending on second click', async () => {
    const user = userEvent.setup();
    render(
      <Wrapper>
        <TopDropsTable window="24h" limit={10} clickable={false} />
      </Wrapper>
    );

    await screen.findByText('facebook');

    const header = screen.getByRole('button', { name: /Δ %/ });
    await user.click(header);

    let dataRows = screen.getAllByRole('row').slice(1);
    expect(within(dataRows[0]).getAllByRole('cell')[0]).toHaveTextContent('facebook');
    expect(within(dataRows[1]).getAllByRole('cell')[0]).toHaveTextContent('youtube');

    await user.click(header);
    dataRows = screen.getAllByRole('row').slice(1);
    expect(within(dataRows[0]).getAllByRole('cell')[0]).toHaveTextContent('youtube');
    expect(within(dataRows[1]).getAllByRole('cell')[0]).toHaveTextContent('facebook');
  });

  it('renders rows with null deltaPct using a placeholder and previous=0', async () => {
    render(
      <Wrapper>
        <TopDropsTable window="24h" limit={10} clickable={false} />
      </Wrapper>
    );

    const instagram = await screen.findByText('instagram');
    const row = instagram.closest('tr')!;
    const cells = within(row).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('instagram');
    expect(cells[4]).toHaveTextContent('0');
    expect(cells[6]).toHaveTextContent('—');
    expect(cells[6]).not.toHaveTextContent('NaN');
  });

  it('keeps rows with null deltaPct at the bottom regardless of sort direction', async () => {
    const user = userEvent.setup();
    render(
      <Wrapper>
        <TopDropsTable window="24h" limit={10} clickable={false} />
      </Wrapper>
    );

    await screen.findByText('instagram');
    const header = screen.getByRole('button', { name: /Δ %/ });

    await user.click(header);
    let dataRows = screen.getAllByRole('row').slice(1);
    expect(within(dataRows[dataRows.length - 1]).getAllByRole('cell')[0]).toHaveTextContent('instagram');

    await user.click(header);
    dataRows = screen.getAllByRole('row').slice(1);
    expect(within(dataRows[dataRows.length - 1]).getAllByRole('cell')[0]).toHaveTextContent('instagram');
  });
});
