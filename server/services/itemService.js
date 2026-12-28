/**
 * Business rules for items: search, sorting, totals and unique serial numbers.
 * It receives the store as a parameter and does not know that the data is in a file.
 */
const { randomUUID } = require('node:crypto');
const { HttpError } = require('../utils/HttpError');

const normalize = (text) => text.toLowerCase();

/** Keeps the items that match the search text and the value range. */
function filterItems(items, { search, minValue = 0, maxValue = Infinity }) {
  const wanted = normalize(search ?? '');
  return items.filter((item) => {
    const matchesText =
      normalize(item.name).includes(wanted) || normalize(item.serialNumber).includes(wanted);
    return matchesText && item.value >= minValue && item.value <= maxValue;
  });
}

/** Returns a sorted copy. Without a sort field, the saved order is kept. */
function sortItems(items, { sort, order }) {
  if (!sort) return items;
  const direction = order === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    const difference =
      sort === 'value'
        ? a.value - b.value
        : a[sort].localeCompare(b[sort], 'en', { sensitivity: 'base', numeric: true });
    return difference * direction;
  });
}

/** Adds in whole cents, because 0.1 + 0.2 is not exactly 0.3 in JavaScript. */
function sumValues(items) {
  const cents = items.reduce((sum, item) => sum + Math.round(item.value * 100), 0);
  return cents / 100;
}

/** Throws 409 if another item has this serial number. `ownId` is the item being edited. */
function assertUniqueSerial(items, serialNumber, ownId) {
  const duplicate = items.some(
    (item) => item.id !== ownId && normalize(item.serialNumber) === normalize(serialNumber)
  );
  if (duplicate) {
    const message = `Another item already has the serial number "${serialNumber}".`;
    throw new HttpError(409, message, { serialNumber: message });
  }
}

/** Returns the position of the item, or throws 404. */
function findIndexOrFail(items, id) {
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) throw new HttpError(404, 'The item was not found.');
  return index;
}

function createItemService(store) {
  return {
    async list(options) {
      const items = sortItems(filterItems(await store.readAll(), options), options);
      return { items, count: items.length, totalValue: sumValues(items) };
    },

    async getById(id) {
      const items = await store.readAll();
      return items[findIndexOrFail(items, id)];
    },

    // store.change() runs one change at a time, so two requests sent together
    // cannot both pass the serial number check.
    create(data) {
      return store.change((items) => {
        assertUniqueSerial(items, data.serialNumber);
        const item = { id: randomUUID(), ...data };
        items.push(item);
        return item;
      });
    },

    update(id, data) {
      return store.change((items) => {
        const index = findIndexOrFail(items, id);
        assertUniqueSerial(items, data.serialNumber, id);
        items[index] = { id, ...data };
        return items[index];
      });
    },

    remove(id) {
      return store.change((items) => {
        const [removed] = items.splice(findIndexOrFail(items, id), 1);
        return removed;
      });
    },
  };
}

module.exports = { createItemService };
