/**
 * Validation rules as plain functions: data in, clean data and error messages out.
 * They know nothing about Express.
 */
const MAX_NAME = 100;
const MAX_OLD_SERIAL = 50; // items saved before the rule may have up to 50 characters
const MAX_CATEGORY = 50;
const MAX_SEARCH = 100;
const MAX_VALUE = 1_000_000_000;
const DEFAULT_CATEGORY = 'Other';

const SORT_FIELDS = ['name', 'serialNumber', 'value'];
const SORT_ORDERS = ['asc', 'desc'];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The team's rule for serial numbers: 5 to 20 characters, only capital letters and digits,
 * in groups separated by one space or one dash. For example AXB 124AXY, S40AZBDE4 or LAP-004217.
 */
const MIN_SERIAL = 5;
const MAX_SERIAL = 20;
const SERIAL_PATTERN = /^[A-Z0-9]+([ -][A-Z0-9]+)*$/;
const SERIAL_MESSAGE = 'Serial number must have 5 to 20 characters: letters and digits, with single spaces or dashes between them, for example AXB 124AXY.';

const isValidSerial = (text) =>
  text.length >= MIN_SERIAL && text.length <= MAX_SERIAL && SERIAL_PATTERN.test(text);

const isValidId = (id) => UUID_PATTERN.test(id);

/** Missing values become '' and texts are trimmed. Other types are returned unchanged. */
function cleanText(value) {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value.trim() : value;
}

/** Returns an error message, or null when the text is fine. */
function textError(label, text, { max, required }) {
  if (typeof text !== 'string') return `${label} must be text.`;
  if (required && text === '') return `${label} is required.`;
  if (text.length > max) return `${label} can have at most ${max} characters.`;
  return null;
}

function valueError(value) {
  if (value === undefined || value === null || value === '') return 'Value is required.';
  if (typeof value !== 'number') return 'Value must be a number, for example 399.99.';
  if (value < 0) return 'Value cannot be negative.';
  if (value > MAX_VALUE) return `Value cannot be larger than ${MAX_VALUE}.`;
  if (Math.round(value * 100) / 100 !== value) return 'Value can have at most 2 decimals.';
  return null;
}

/** True only for days that exist, so 2024-02-30 is refused. */
function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** Today in the time zone that is furthest ahead (UTC+14), so no user's "today" is refused. */
function latestToday() {
  return new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function dateError(date) {
  if (date === '') return null; // optional
  if (typeof date !== 'string' || !isRealDate(date)) {
    return 'Purchase date must be a real date written as YYYY-MM-DD.';
  }
  if (date > latestToday()) return 'Purchase date cannot be in the future.';
  return null;
}

/**
 * Checks the body of POST and PUT. Unknown fields, including `id`, are ignored.
 * The form of the serial number is checked in itemService.js, because an item saved before the rule
 * existed may keep its old number, and only the service knows what was saved.
 */
function checkItem(body) {
  const input = body ?? {};
  const name = cleanText(input.name);
  const serialNumber = cleanText(input.serialNumber);
  const category = cleanText(input.category);
  const purchaseDate = cleanText(input.purchaseDate);

  const messages = {
    name: textError('Name', name, { max: MAX_NAME, required: true }),
    serialNumber: textError('Serial number', serialNumber, { max: MAX_OLD_SERIAL, required: true }),
    value: valueError(input.value),
    category: textError('Category', category, { max: MAX_CATEGORY, required: false }),
    purchaseDate: dateError(purchaseDate),
  };
  // Keep only the fields that have a message
  const errors = Object.fromEntries(Object.entries(messages).filter(([, message]) => message));

  return {
    errors,
    item: {
      name,
      serialNumber,
      value: input.value,
      category: category || DEFAULT_CATEGORY,
      purchaseDate: purchaseDate || null,
    },
  };
}

/** Checks the query string of the list and of the CSV export. Empty parameters are ignored. */
function checkListQuery(query) {
  const errors = {};
  const options = { order: 'asc' };

  // A parameter sent twice (?sort=name&sort=value) arrives as an array
  const read = (key) => {
    const text = cleanText(query[key]);
    if (typeof text === 'string') return text;
    errors[key] = `${key} can be sent only once.`;
    return '';
  };

  const search = read('search');
  if (search.length > MAX_SEARCH) errors.search = `search can have at most ${MAX_SEARCH} characters.`;
  else if (search) options.search = search;

  for (const key of ['minValue', 'maxValue']) {
    const text = read(key);
    if (text === '') continue;
    if (/^\d+(\.\d+)?$/.test(text)) options[key] = Number(text);
    else errors[key] = `${key} must be a number of 0 or more.`;
  }
  if (options.minValue > options.maxValue) {
    errors.minValue = 'minValue cannot be greater than maxValue.';
  }

  const sort = read('sort');
  if (sort && !SORT_FIELDS.includes(sort)) errors.sort = `sort must be one of: ${SORT_FIELDS.join(', ')}.`;
  else if (sort) options.sort = sort;

  const order = read('order');
  if (order && !SORT_ORDERS.includes(order)) errors.order = 'order must be asc or desc.';
  else if (order) options.order = order;

  return { errors, options };
}

module.exports = { checkItem, checkListQuery, isValidId, isValidSerial, SERIAL_MESSAGE };
