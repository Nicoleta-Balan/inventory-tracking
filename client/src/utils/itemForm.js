import { parseMoney } from './format';

/**
 * Rules of the item form, as plain functions without React, so they are easy to test.
 * They repeat the server's rules, so the user sees mistakes before anything is sent.
 * The server still checks everything again, because browser checks can be bypassed.
 */
export const MAX_VALUE = 1_000_000_000;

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

/** Returns { field: message } for every field with a mistake; {} means the form is valid. */
export const validateItemForm = (form) => {
  const errors = {};

  const checkText = (field, label, maxLength, required) => {
    const length = form[field].trim().length;
    if (required && length === 0) errors[field] = `Enter the ${label}.`;
    else if (length > maxLength) errors[field] = `The ${label} can have at most ${maxLength} characters.`;
  };

  checkText('name', 'name', 100, true);
  checkText('serialNumber', 'serial number', 50, true);
  checkText('category', 'category', 50, false);

  const value = parseMoney(form.value);
  if (form.value.trim() === '') errors.value = 'Enter the estimated value.';
  else if (Number.isNaN(value)) errors.value = 'Enter the value as a number, for example 399.99.';
  else if (value > MAX_VALUE) errors.value = 'The value is too large.';

  if (form.purchaseDate > today()) errors.purchaseDate = 'The purchase date cannot be in the future.';

  return errors;
};
