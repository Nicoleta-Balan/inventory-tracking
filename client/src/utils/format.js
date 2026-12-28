const moneyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const dateFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });

/** 399 -> "$399.00". The server stores plain numbers; the currency sign exists only on screen. */
export const formatMoney = (value) => moneyFormatter.format(value);

/** "2024-03-15" -> "15 Mar 2024". UTC keeps the day the same in every time zone. */
export const formatDate = (isoDate) => (isoDate ? dateFormatter.format(new Date(isoDate)) : '-');

/**
 * Reads an amount typed by the user and returns a number, or NaN if it is not a valid amount.
 * Accepts "399", "399.99", "399,99", "$1,299.99". Rejects letters, minus signs and 3 decimals.
 */
export const parseMoney = (text) => {
  let clean = text.trim().replace(/^\$\s*/, '');
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(clean)) {
    clean = clean.replaceAll(',', ''); // the commas separate thousands: 1,299.99
  } else {
    clean = clean.replace(',', '.'); // the comma is the decimal sign: 399,99
  }
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Number(clean) : NaN;
};
