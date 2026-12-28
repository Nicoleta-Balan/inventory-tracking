import { parseMoney } from './format';

/**
 * The search and sort settings. They are kept in the page address (?search=tv&sort=value), so the
 * inventory page, the report and the CSV file all show the same items.
 */
export const DEFAULT_FILTERS = { search: '', minValue: '', maxValue: '', sort: 'name', order: 'asc' };

export const SORT_COLUMNS = { name: 'Name', serialNumber: 'Serial number', value: 'Value' };

/** Address -> filters. Unknown sort settings fall back to the default. */
export const readFilters = (searchParams) => {
  const filters = { ...DEFAULT_FILTERS };
  for (const key of Object.keys(filters)) filters[key] = searchParams.get(key) ?? filters[key];
  if (!Object.hasOwn(SORT_COLUMNS, filters.sort)) filters.sort = DEFAULT_FILTERS.sort;
  if (!['asc', 'desc'].includes(filters.order)) filters.order = DEFAULT_FILTERS.order;
  return filters;
};

/** Filters -> address, leaving out everything that has its default value */
export const toQueryString = (filters) =>
  new URLSearchParams(Object.entries(filters).filter(([key, value]) => value !== DEFAULT_FILTERS[key])).toString();

/** Checks the value range. Returns a message, or null if the range is fine. */
export const validateRange = ({ minValue, maxValue }) => {
  const min = minValue.trim() ? parseMoney(minValue) : 0;
  const max = maxValue.trim() ? parseMoney(maxValue) : Infinity;
  if (Number.isNaN(min) || Number.isNaN(max)) return 'Enter the value range as numbers, for example 100 and 500.';
  if (min > max) return 'The minimum value must not be larger than the maximum value.';
  return null;
};

/** Filters -> parameters for the API: amounts become numbers, empty fields are left out */
export const toApiParams = ({ search, minValue, maxValue, sort, order }) => ({
  ...(search.trim() && { search: search.trim() }),
  ...(minValue.trim() && { minValue: parseMoney(minValue) }),
  ...(maxValue.trim() && { maxValue: parseMoney(maxValue) }),
  sort,
  order,
});

/** Next sort setting after a click on a column header: same column reverses, new column starts ascending */
export const nextSort = (filters, column) => ({
  sort: column,
  order: filters.sort === column && filters.order === 'asc' ? 'desc' : 'asc',
});

export const hasSearch = ({ search, minValue, maxValue }) =>
  Boolean(search.trim() || minValue.trim() || maxValue.trim());
