/**
 * Business rules for items: search, sorting, totals and unique serial numbers.
 * Every item has the id of its owner (userId), and users reach only their own items.
 * It receives the store as a parameter and does not know that the data is in a file.
 */
const { randomUUID } = require('node:crypto');
const { HttpError } = require('../utils/HttpError');
const { isValidSerial, SERIAL_MESSAGE } = require('../validation/itemRules');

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

/**
 * Returns the serial number in capital letters, or throws 400 if it does not follow the rule.
 * `savedSerial` is the number the item already has: it may stay, even if it is older than the rule.
 */
function standardSerial(serialNumber, savedSerial) {
  if (serialNumber === savedSerial) return serialNumber;
  const capitals = serialNumber.toUpperCase();
  if (!isValidSerial(capitals)) {
    throw new HttpError(400, 'Please correct the highlighted fields.', { serialNumber: SERIAL_MESSAGE });
  }
  return capitals;
}

/** Throws 409 if another item in the same inventory has this serial number. `ownId` is the item being edited. */
function assertUniqueSerial(items, userId, serialNumber, ownId) {
  const duplicate = items.some(
    (item) =>
      item.userId === userId &&
      item.id !== ownId &&
      normalize(item.serialNumber) === normalize(serialNumber)
  );
  if (duplicate) {
    const message = `Another item already has the serial number "${serialNumber}".`;
    throw new HttpError(409, message, { serialNumber: message });
  }
}

/** Returns the position of the item. Throws 404 if there is none, 403 if it is another user's. */
function findIndexOrFail(items, userId, id) {
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) throw new HttpError(404, 'The item was not found.');
  if (items[index].userId !== userId) throw new HttpError(403, 'This item belongs to another account.');
  return index;
}

function createItemService(store) {
  return {
    async list(userId, options) {
      const own = (await store.readAll()).filter((item) => item.userId === userId);
      const items = sortItems(filterItems(own, options), options);
      return { items, count: items.length, totalValue: sumValues(items) };
    },

    async getById(userId, id) {
      const items = await store.readAll();
      return items[findIndexOrFail(items, userId, id)];
    },

    // store.change() runs one change at a time, so two requests sent together
    // cannot both pass the serial number check.
    create(userId, data) {
      return store.change((items) => {
        const serialNumber = standardSerial(data.serialNumber);
        assertUniqueSerial(items, userId, serialNumber);
        const item = { id: randomUUID(), userId, ...data, serialNumber };
        items.push(item);
        return item;
      });
    },

    update(userId, id, data) {
      return store.change((items) => {
        const index = findIndexOrFail(items, userId, id);
        const serialNumber = standardSerial(data.serialNumber, items[index].serialNumber);
        assertUniqueSerial(items, userId, serialNumber, id);
        items[index] = { id, userId, ...data, serialNumber };
        return items[index];
      });
    },

    remove(userId, id) {
      return store.change((items) => {
        const [removed] = items.splice(findIndexOrFail(items, userId, id), 1);
        return removed;
      });
    },
  };
}

module.exports = { createItemService };
