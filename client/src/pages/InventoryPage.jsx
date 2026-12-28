import { useEffect, useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import ExportCsvButton from '../components/ExportCsvButton';
import ItemTable from '../components/ItemTable';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import Summary from '../components/Summary';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useItems } from '../hooks/useItems';
import { deleteItem, getErrorMessage } from '../services/itemsApi';
import { DEFAULT_FILTERS, hasSearch, nextSort, readFilters, toQueryString, validateRange } from '../utils/filters';

/** Main page: search, sortable table, total value, delete, and links to the report and CSV file */
const InventoryPage = () => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // The filters start from the address, so they survive a refresh and the way back from the report
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const queryString = toQueryString(filters);
  const appliedQuery = useDebouncedValue(queryString); // changes only after the user stops typing
  const { data, loading, error, reload } = useItems(appliedQuery);

  const [notice, setNotice] = useState(location.state?.notice ?? null); // "... was added", from the form page
  const [exportError, setExportError] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Keep the address in step with the filters. replace: typing does not fill the Back button's history.
  // This also drops location.state, so the notice does not come back after a refresh.
  useEffect(() => {
    setSearchParams(appliedQuery, { replace: true });
  }, [appliedQuery, setSearchParams]);

  const changeFilters = (changes) => setFilters((previous) => ({ ...previous, ...changes }));

  const clearSearch = () =>
    changeFilters({ search: DEFAULT_FILTERS.search, minValue: DEFAULT_FILTERS.minValue, maxValue: DEFAULT_FILTERS.maxValue });

  const closeDialog = () => {
    setItemToDelete(null);
    setDeleteError(null);
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteItem(itemToDelete.id);
      setNotice(`${itemToDelete.name} was deleted.`);
      closeDialog();
      reload();
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'The item could not be deleted.'));
    } finally {
      setDeleting(false);
    }
  };

  const rangeError = validateRange(filters);
  const searching = hasSearch(filters);

  /** Exactly one of: error, loading, empty, table */
  const renderContent = () => {
    if (rangeError) return null; // the message is already under the search bar
    if (error) {
      return (
        <Alert message={error}>
          <button type="button" className="btn" onClick={reload}>
            Try again
          </button>
        </Alert>
      );
    }
    if (!data) return <p role="status">Loading items...</p>;
    if (data.items.length === 0) {
      return (
        <div className="empty-state">
          <p className="mb-4">
            {searching ? 'No items match this search.' : 'The inventory is empty.'}
          </p>
          {searching ? (
            <button type="button" className="btn" onClick={clearSearch}>
              Clear search
            </button>
          ) : (
            <Link to="/items/new" className="btn btn-primary">
              Add the first item
            </Link>
          )}
        </div>
      );
    }
    return (
      // While new results load, the old table stays visible but faded, so the page does not jump
      <div aria-busy={loading} className={loading ? 'opacity-60' : ''}>
        <Summary items={data.items} totalValue={data.totalValue} />
        <ItemTable
          items={data.items}
          totalValue={data.totalValue}
          filters={filters}
          onSort={(column) => changeFilters(nextSort(filters, column))}
          onDelete={setItemToDelete}
        />
      </div>
    );
  };

  const nothingToShow = Boolean(rangeError || error) || !data?.items.length;

  return (
    <>
      <PageHeader title="Items" description="Everything you own, in one place.">
        <ExportCsvButton filters={filters} disabled={nothingToShow} onError={setExportError} />
        <Link to={{ pathname: '/report', search: queryString }} className="btn">
          <FileText className="size-4" />
          Printable report
        </Link>
        <Link to="/items/new" className="btn btn-primary">
          <Plus className="size-4" />
          Add item
        </Link>
      </PageHeader>

      {notice && <Alert type="success" message={notice} />}
      {exportError && <Alert message={exportError} />}

      <SearchBar
        filters={filters}
        rangeError={rangeError}
        onChange={changeFilters}
        onClear={clearSearch}
        canClear={searching}
      />
      {renderContent()}

      <ConfirmDialog
        open={itemToDelete !== null}
        title="Delete this item?"
        message={itemToDelete ? `${itemToDelete.name} (${itemToDelete.serialNumber}) will be removed for good.` : ''}
        confirmLabel="Delete"
        busy={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={closeDialog}
      />
    </>
  );
};

export default InventoryPage;
