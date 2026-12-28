import { describe, expect, it } from 'vitest';
import { nextSort, readFilters, toApiParams, toQueryString, validateRange } from './filters';
import { formatMoney, parseMoney } from './format';
import { EMPTY_FORM, formToItem, itemToForm, validateItemForm } from './itemForm';

describe('money', () => {
  it('formats numbers as dollars', () => {
    expect(formatMoney(399)).toBe('$399.00');
    expect(formatMoney(1299.5)).toBe('$1,299.50');
  });

  it.each([
    ['399', 399],
    [' 399.99 ', 399.99],
    ['399,99', 399.99],
    ['$1,299.99', 1299.99],
    ['0', 0],
  ])('reads "%s" as %d', (text, expected) => {
    expect(parseMoney(text)).toBe(expected);
  });

  it.each(['', 'abc', '-5', '1.999', '12abc', '1,2,3'])('refuses "%s"', (text) => {
    expect(parseMoney(text)).toBeNaN();
  });
});

describe('item form rules', () => {
  const validForm = { name: 'Xbox One', serialNumber: 'XBX-000124', value: '399', category: '', purchaseDate: '' };

  it('requires name, serial number and value, but not category and date', () => {
    expect(Object.keys(validateItemForm(EMPTY_FORM))).toEqual(['name', 'serialNumber', 'value']);
    expect(validateItemForm(validForm)).toEqual({});
  });

  it.each(['X124', 'AXB/124', 'AXB  124', 'AXB -124', '-AXB124', 'A'.repeat(21)])('refuses the serial number "%s"', (serialNumber) => {
    expect(validateItemForm({ ...validForm, serialNumber })).toHaveProperty('serialNumber');
  });

  it.each(['AXB 124AXY', 'S40AZBDE4', 'LAP-004217'])('accepts the serial number "%s"', (serialNumber) => {
    expect(validateItemForm({ ...validForm, serialNumber })).toEqual({});
  });

  it('accepts small letters, and an older number that the item already has', () => {
    expect(validateItemForm({ ...validForm, serialNumber: 'xbx-000124' })).toEqual({});
    expect(validateItemForm({ ...validForm, serialNumber: 'A/1' }, 'A/1')).toEqual({});
  });

  it('refuses a purchase date in the future', () => {
    expect(validateItemForm({ ...validForm, purchaseDate: '2999-01-01' })).toHaveProperty('purchaseDate');
  });

  it('sends the value as a number and an empty date as null', () => {
    expect(formToItem(validForm)).toEqual({ ...validForm, value: 399, purchaseDate: null });
  });

  it('keeps an item the same when it goes into the form and back', () => {
    const item = { name: 'TV', serialNumber: 'S40', value: 599.99, category: 'Electronics', purchaseDate: '2024-03-15' };
    expect(formToItem(itemToForm(item))).toEqual(item);
  });
});

describe('filters', () => {
  it('survive a trip through the page address', () => {
    const filters = { search: 'tv & radio', minValue: '100', maxValue: '', sort: 'value', order: 'desc' };
    expect(readFilters(new URLSearchParams(toQueryString(filters)))).toEqual(filters);
  });

  it('fall back to sorting by name when the address has an unknown column', () => {
    expect(readFilters(new URLSearchParams('sort=password&order=up'))).toMatchObject({ sort: 'name', order: 'asc' });
  });

  it('become API parameters without the empty ones', () => {
    const filters = readFilters(new URLSearchParams('minValue=$100'));
    expect(toApiParams(filters)).toEqual({ minValue: 100, sort: 'name', order: 'asc' });
  });

  it('report a range that is not numeric or is the wrong way round', () => {
    expect(validateRange({ minValue: '100', maxValue: '500' })).toBeNull();
    expect(validateRange({ minValue: 'abc', maxValue: '' })).toMatch(/as numbers/);
    expect(validateRange({ minValue: '500', maxValue: '100' })).toMatch(/must not be larger/);
  });

  it('reverse on a second click on the same column', () => {
    expect(nextSort({ sort: 'name', order: 'asc' }, 'name')).toEqual({ sort: 'name', order: 'desc' });
    expect(nextSort({ sort: 'name', order: 'desc' }, 'value')).toEqual({ sort: 'value', order: 'asc' });
  });
});
