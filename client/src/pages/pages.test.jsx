import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { client, httpError } from '../test/mockAxios';

vi.mock('axios', async () => (await import('../test/mockAxios')).axiosModule);

const XBOX = { id: 'a1', name: 'Xbox One', serialNumber: 'AXB124AXY', value: 399, category: 'Electronics', purchaseDate: '2024-11-29' };
const TV = { id: 'b2', name: 'Samsung TV', serialNumber: 'S40AZBDE4', value: 599.99, category: 'Electronics', purchaseDate: null };

/** Opens the app at an address, as if it was typed in the browser */
const openPage = (address) => {
  render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>
  );
  return userEvent.setup();
};

beforeEach(() => {
  client.get.mockReset().mockResolvedValue({ data: { success: true, items: [XBOX, TV], count: 2, totalValue: 998.99 } });
  client.post.mockReset();
  client.put.mockReset();
  client.delete.mockReset();
});

describe('inventory page', () => {
  it('shows the items with formatted values and the total', async () => {
    openPage('/');
    expect(await screen.findByRole('rowheader', { name: /Xbox One/ })).toBeInTheDocument();
    expect(screen.getByText('$599.99')).toBeInTheDocument();
    expect(screen.getByText('$998.99')).toBeInTheDocument();
  });

  it('asks the server for the new order when a column header is clicked', async () => {
    const user = openPage('/');
    await user.click(await screen.findByRole('button', { name: 'Value' }));

    expect(screen.getByRole('columnheader', { name: 'Value' })).toHaveAttribute('aria-sort', 'ascending');
    await waitFor(() =>
      expect(client.get).toHaveBeenLastCalledWith('', expect.objectContaining({ params: { sort: 'value', order: 'asc' } }))
    );
  });

  it('sends the search text and value range together, once typing stops', async () => {
    const user = openPage('/');
    await user.type(screen.getByLabelText('Name or serial number'), 'tv');
    await user.type(screen.getByLabelText('Minimum value ($)'), '100');
    await user.type(screen.getByLabelText('Maximum value ($)'), '600');

    await waitFor(() =>
      expect(client.get).toHaveBeenLastCalledWith(
        '',
        expect.objectContaining({ params: { search: 'tv', minValue: 100, maxValue: 600, sort: 'name', order: 'asc' } })
      )
    );
  });

  it('explains a value range that is the wrong way round', async () => {
    openPage('/?minValue=500&maxValue=100');
    expect(await screen.findByRole('alert')).toHaveTextContent('must not be larger');
    expect(client.get).not.toHaveBeenCalled();
  });

  it('says so when the server cannot be reached, and can try again', async () => {
    client.get.mockRejectedValueOnce(new Error('Network Error'));
    const user = openPage('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('The server cannot be reached');

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('rowheader', { name: /Xbox One/ })).toBeInTheDocument();
  });

  it('shows different messages for an empty inventory and a search without results', async () => {
    client.get.mockResolvedValue({ data: { success: true, items: [], count: 0, totalValue: 0 } });
    const user = openPage('/');
    expect(await screen.findByText('The inventory is empty.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Name or serial number'), 'zzz');
    expect(await screen.findByText('No items match this search.')).toBeInTheDocument();
  });

  it('deletes only after confirmation', async () => {
    client.delete.mockResolvedValue({ data: { success: true, item: XBOX } });
    const user = openPage('/');
    await user.click(await screen.findByRole('button', { name: 'Delete Xbox One' }));
    const dialog = screen.getByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(client.delete).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Delete Xbox One' }));
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(client.delete).toHaveBeenCalledWith('/a1');
    expect(await screen.findByText('Xbox One was deleted.')).toBeInTheDocument();
  });
});

describe('item form', () => {
  const fillForm = async (user) => {
    await user.type(screen.getByLabelText('Name'), 'Xbox One');
    await user.type(screen.getByLabelText('Serial number'), 'AXB124AXY');
    await user.type(screen.getByLabelText('Estimated value ($)'), '399');
  };

  it('shows a message for every mistake and sends nothing', async () => {
    const user = openPage('/items/new');
    await user.type(screen.getByLabelText('Estimated value ($)'), 'cheap');
    await user.click(screen.getByRole('button', { name: 'Add item' }));

    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Enter the name.');
    expect(screen.getByLabelText('Estimated value ($)')).toHaveAccessibleDescription(/as a number/);
    expect(screen.getByLabelText('Name')).toHaveFocus();
    expect(client.post).not.toHaveBeenCalled();
  });

  it('adds an item with a numeric value and returns to the table', async () => {
    client.post.mockResolvedValue({ data: { success: true, item: XBOX } });
    const user = openPage('/items/new');
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Add item' }));

    expect(client.post).toHaveBeenCalledWith('', {
      name: 'Xbox One',
      serialNumber: 'AXB124AXY',
      value: 399,
      category: '',
      purchaseDate: null,
    });
    expect(await screen.findByText('Xbox One was added.')).toBeInTheDocument();
  });

  it('shows a duplicate serial number (409) next to that field and keeps the text', async () => {
    client.post.mockRejectedValue(httpError(409, { success: false, message: 'This serial number is already used.' }));
    const user = openPage('/items/new');
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Add item' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Serial number')).toHaveAccessibleDescription('This serial number is already used.')
    );
    expect(screen.getByLabelText('Name')).toHaveValue('Xbox One');
  });

  it('loads an existing item for editing and saves it with PUT', async () => {
    client.get.mockImplementation(async (path) =>
      path === '/a1' ? { data: { item: XBOX } } : { data: { items: [XBOX], totalValue: 399 } }
    );
    client.put.mockResolvedValue({ data: { success: true, item: XBOX } });
    const user = openPage('/items/a1/edit');

    const value = await screen.findByLabelText('Estimated value ($)');
    expect(value).toHaveValue('399.00');
    await user.clear(value);
    await user.type(value, '350');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(client.put).toHaveBeenCalledWith('/a1', expect.objectContaining({ value: 350, serialNumber: 'AXB124AXY' }));
  });
});

describe('report page', () => {
  it('has the three required columns, the total, and a print button', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const user = openPage('/report?search=x');

    const headers = await screen.findAllByRole('columnheader');
    expect(headers.map((header) => header.textContent)).toEqual(['Name', 'Serial Number', 'Value']);
    expect(screen.getByText('$998.99')).toBeInTheDocument();
    expect(screen.getByText(/contains "x"/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Print report' }));
    expect(print).toHaveBeenCalled();
  });
});
