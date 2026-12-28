import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage, getItems } from '../services/itemsApi';
import { readFilters, toApiParams, validateRange } from '../utils/filters';

/**
 * Loads the items for a query string such as "search=tv&sort=value".
 * Used by both the inventory page and the report. reload() repeats the request.
 */
export const useItems = (queryString) => {
  const [data, setData] = useState(null); // { items, totalValue }, or null before the first answer
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const filters = readFilters(new URLSearchParams(queryString));
    const controller = new AbortController();

    const load = async () => {
      const rangeError = validateRange(filters);
      if (rangeError) {
        setError(rangeError);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        setData(await getItems(toApiParams(filters), controller.signal));
      } catch (err) {
        if (!controller.signal.aborted) setError(getErrorMessage(err, 'The items could not be loaded.'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    // If the filters change before the answer arrives, the old request is cancelled
    return () => controller.abort();
  }, [queryString, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  return { data, loading, error, reload };
};
