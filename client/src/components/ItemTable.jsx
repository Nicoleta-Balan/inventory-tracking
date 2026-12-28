import { Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SORT_COLUMNS } from '../utils/filters';
import { formatDate, formatMoney } from '../utils/format';

/** Column header with a sort button. aria-sort tells screen readers which column is sorted. */
const SortHeader = ({ column, filters, onSort, alignRight = false }) => {
  const active = filters.sort === column;
  const arrow = filters.order === 'asc' ? '▲' : '▼';

  return (
    <th
      scope="col"
      aria-sort={active ? (filters.order === 'asc' ? 'ascending' : 'descending') : undefined}
      className={`px-3 py-2 ${alignRight ? 'text-right' : 'text-left'}`}
    >
      {/* In the right-aligned column the arrow goes first, so the text stays above the numbers */}
      <button
        type="button"
        onClick={() => onSort(column)}
        className={`inline-flex cursor-pointer items-center gap-1 py-1 text-left font-semibold hover:underline ${alignRight ? 'flex-row-reverse' : ''}`}
      >
        {SORT_COLUMNS[column]}
        <span aria-hidden="true" className={`text-xs ${active ? '' : 'invisible'}`}>
          {arrow}
        </span>
      </button>
    </th>
  );
};

/**
 * The inventory table. From the md width up it is a normal table. On phones every row becomes a
 * small two-column grid: name and value on the first line, serial number and buttons on the second.
 */
const ItemTable = ({ items, totalValue, filters, onSort, onDelete }) => (
  <div className="card overflow-hidden">
    <table className="block w-full text-sm md:table">
      <caption className="sr-only">Inventory items</caption>
      <thead className="block border-b border-slate-200 bg-slate-50 text-slate-700 md:table-header-group">
        <tr className="flex justify-between md:table-row">
          <SortHeader column="name" filters={filters} onSort={onSort} />
          <SortHeader column="serialNumber" filters={filters} onSort={onSort} />
          <th scope="col" className="hidden px-3 py-2 text-left font-semibold md:table-cell">
            Category
          </th>
          <th scope="col" className="hidden px-3 py-2 text-left font-semibold md:table-cell">
            Purchase date
          </th>
          <SortHeader column="value" filters={filters} onSort={onSort} alignRight />
          <th scope="col" className="hidden px-3 py-2 md:table-cell">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {items.map((item) => (
          <tr
            key={item.id}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-slate-200 px-3 py-3 md:table-row"
          >
            <th scope="row" className="text-left font-medium [overflow-wrap:anywhere] md:px-3 md:py-3">
              {item.name}
              <span className="block text-xs font-normal text-slate-600 md:hidden">
                {item.category}
                {item.purchaseDate && `, ${formatDate(item.purchaseDate)}`}
              </span>
            </th>
            {/* order-1 puts the serial number after the value on phones */}
            <td className="order-1 font-mono [overflow-wrap:anywhere] md:px-3 md:py-3">{item.serialNumber}</td>
            <td className="hidden min-w-28 px-3 py-3 [overflow-wrap:anywhere] md:table-cell">{item.category}</td>
            <td className="hidden px-3 py-3 whitespace-nowrap md:table-cell">{formatDate(item.purchaseDate)}</td>
            <td className="text-right whitespace-nowrap tabular-nums md:px-3 md:py-3">{formatMoney(item.value)}</td>
            <td className="order-1 text-right whitespace-nowrap md:px-3 md:py-3">
              <Link
                to={`/items/${item.id}/edit`}
                aria-label={`Edit ${item.name}`}
                title="Edit"
                className="inline-block rounded-lg p-2 align-middle text-slate-700 hover:bg-slate-200"
              >
                <Pencil className="size-4" />
              </Link>
              <button
                type="button"
                aria-label={`Delete ${item.name}`}
                onClick={() => onDelete(item)}
                title="Delete"
                className="-mr-2 cursor-pointer rounded-lg p-2 align-middle text-red-700 hover:bg-red-100"
              >
                <Trash2 className="size-4" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot className="block bg-slate-50 font-semibold md:table-footer-group">
        <tr className="flex justify-between md:table-row">
          <td colSpan={4} className="px-3 py-3">
            Total value ({items.length} {items.length === 1 ? 'item' : 'items'})
          </td>
          <td className="px-3 py-3 text-right tabular-nums">{formatMoney(totalValue)}</td>
          <td className="hidden md:table-cell" />
        </tr>
      </tfoot>
    </table>
  </div>
);

export default ItemTable;
