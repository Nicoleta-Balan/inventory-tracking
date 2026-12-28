import { useState } from 'react';
import { Printer } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import ExportCsvButton from '../components/ExportCsvButton';
import { useItems } from '../hooks/useItems';
import { hasSearch, readFilters } from '../utils/filters';
import { formatMoney } from '../utils/format';

const dateFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' });

/** One line that says which items are in the report, so a printed page is clear on its own */
const describeFilters = (filters) => {
  if (!hasSearch(filters)) return 'All items';
  const parts = [];
  if (filters.search.trim()) parts.push(`name or serial number contains "${filters.search.trim()}"`);
  if (filters.minValue.trim()) parts.push(`value from $${filters.minValue.trim().replace(/^\$\s*/, '')}`);
  if (filters.maxValue.trim()) parts.push(`value up to $${filters.maxValue.trim().replace(/^\$\s*/, '')}`);
  return `Only items where ${parts.join(', ')}`;
};

/**
 * Printable HTML report with the three columns from the project requirements.
 * Classes that start with print: apply only on paper; the header and buttons are hidden there.
 */
const ReportPage = () => {
  const [searchParams] = useSearchParams();
  const [exportError, setExportError] = useState(null);
  const filters = readFilters(searchParams);
  const queryString = searchParams.toString();
  const { data, loading, error, reload } = useItems(queryString);

  if (error) {
    return (
      <Alert message={error}>
        <button type="button" className="btn" onClick={reload}>
          Try again
        </button>
      </Alert>
    );
  }
  if (loading || !data) return <p role="status">Loading report...</p>;

  return (
    <>
      <div className="mb-5 flex flex-wrap justify-between gap-3 print:hidden">
        <Link to={{ pathname: '/', search: queryString }} className="btn">
          Back to the items
        </Link>
        <div className="flex flex-wrap gap-2">
          <ExportCsvButton filters={filters} disabled={data.items.length === 0} onError={setExportError} />
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer className="size-4" />
            Print report
          </button>
        </div>
      </div>
      {exportError && <Alert message={exportError} />}

      <article className="card mx-auto max-w-3xl p-4 sm:p-8 print:max-w-none print:border-0 print:p-0 print:shadow-none">
        <h1 className="text-2xl font-semibold">Inventory report</h1>
        <p className="mt-1 text-sm text-slate-700">{dateFormatter.format(new Date())}</p>
        <p className="mb-6 text-sm text-slate-700">{describeFilters(filters)}</p>

        {data.items.length === 0 ? (
          <p>There are no items to report.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b-2 border-slate-800 text-left">
              <tr>
                <th scope="col" className="py-2 pr-3">
                  Name
                </th>
                <th scope="col" className="py-2 pr-3">
                  Serial Number
                </th>
                <th scope="col" className="py-2 text-right">
                  Value
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} className="break-inside-avoid border-b border-slate-300">
                  <td className="py-2 pr-3 [overflow-wrap:anywhere]">{item.name}</td>
                  <td className="py-2 pr-3 font-mono [overflow-wrap:anywhere]">{item.serialNumber}</td>
                  <td className="py-2 text-right tabular-nums">{formatMoney(item.value)}</td>
                </tr>
              ))}
              {/* In tbody, not tfoot: browsers repeat tfoot on every printed page */}
              <tr className="break-inside-avoid font-semibold">
                <td colSpan={2} className="py-3">
                  Total ({data.items.length} {data.items.length === 1 ? 'item' : 'items'})
                </td>
                <td className="py-3 text-right tabular-nums">{formatMoney(data.totalValue)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </article>
    </>
  );
};

export default ReportPage;
