/** Builds the CSV report: Name, Serial Number, Value. */

const BOM = '\uFEFF'; // tells Excel that the file is UTF-8, so diacritics are shown correctly

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Excel runs cells that start with = + - @ as formulas; a leading ' keeps them as text. */
const asPlainText = (text) => (/^[=+\-@]/.test(text) ? `'${text}` : text);

/** Cells with a comma, a quote or a new line are quoted, and quotes inside are doubled. */
const escapeCell = (text) => (/[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);

function itemsToCsv(items) {
  const rows = items.map((item) => [
    asPlainText(item.name),
    asPlainText(item.serialNumber),
    money.format(item.value),
  ]);
  const lines = [['Name', 'Serial Number', 'Value'], ...rows].map((row) => row.map(escapeCell).join(','));
  return `${BOM}${lines.join('\r\n')}\r\n`;
}

module.exports = { itemsToCsv };
