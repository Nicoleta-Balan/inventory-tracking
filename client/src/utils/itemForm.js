import { parseMoney } from './format';

/**
 * Rules of the item form, as plain functions without React, so they are easy to test.
 * They repeat the server's rules, so the user sees mistakes before anything is sent.
 * The server still checks everything again, because browser checks can be bypassed.
 */
export const MAX_VALUE = 1_000_000_000;

/**
 * The team's rule: 5 to 20 characters, letters and digits in groups separated by one space or one dash.
 * Small letters are fine here (the i at the end), because the server makes them capitals.
 */
const SERIAL_PATTERN = /^[A-Z0-9]+([ -][A-Z0-9]+)*$/i;
const isValidSerial = (text) => text.length >= 5 && text.length <= 20 && SERIAL_PATTERN.test(text);

export const EMPTY_FORM = { name: '', serialNumber: '', value: '', category: '', purchaseDate: '' };

/** Today as YYYY-MM-DD, in the user's own time zone */
export const today = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

/** Item from the API -> text for the inputs */
export const itemToForm = (item) => ({
  name: item.name,
  serialNumber: item.serialNumber,
  value: item.value.toFixed(2),
  category: item.category ?? '',
  purchaseDate: item.purchaseDate?.slice(0, 10) ?? '',
});

/** Text from the inputs -> body for the API, where value is a number and a missing date is null */
export const formToItem = (form) => ({
  name: form.name.trim(),
  serialNumber: form.serialNumber.trim(),
  value: parseMoney(form.value),
  category: form.category.trim(),
  purchaseDate: form.purchaseDate || null,
});

/**
 * Returns { field: message } for every field with a mistake; {} means the form is valid.
 * `savedSerial` is the number an existing item already has. It may stay, even if it is older than the rule.
 */
export const validateItemForm = (form, savedSerial = '') => {
  const errors = {};

  const checkText = (field, label, maxLength, required) => {
    const length = form[field].trim().length;
    if (required && length === 0) errors[field] = `Enter the ${label}.`;
    else if (length > maxLength) errors[field] = `The ${label} can have at most ${maxLength} characters.`;
  };

  checkText('name', 'name', 100, true);
  const serialNumber = form.serialNumber.trim();
  if (serialNumber === '') errors.serialNumber = 'Enter the serial number.';
  else if (serialNumber !== savedSerial && !isValidSerial(serialNumber)) {
    errors.serialNumber = 'Use 5 to 20 letters and digits, with single spaces or dashes between them, for example AXB 124AXY.';
  }
  checkText('category', 'category', 50, false);

  const value = parseMoney(form.value);
  if (form.value.trim() === '') errors.value = 'Enter the estimated value.';
  else if (Number.isNaN(value)) errors.value = 'Enter the value as a number, for example 399.99.';
  else if (value > MAX_VALUE) errors.value = 'The value is too large.';

  if (form.purchaseDate > today()) errors.purchaseDate = 'The purchase date cannot be in the future.';

  return errors;
};
