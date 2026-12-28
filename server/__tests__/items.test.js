/**
 * API tests with Supertest. Every test gets its own app and its own temporary data file,
 * so the real data/items.json is never touched and the order of the tests does not matter.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The server uses CommonJS, so it is loaded with require
const require = createRequire(import.meta.url);
const { createApp } = require('../app.js');

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const PASSWORD = 'correct horse';
const XBOX = {
  name: 'Xbox One',
  serialNumber: 'XBX-000124',
  value: 399,
  category: 'Electronics',
  purchaseDate: '2024-11-29',
};
const TV = { ...XBOX, name: 'Samsung TV', serialNumber: 'STV-000040', value: 599.99 };
const LAMP = { name: 'desk lamp', serialNumber: 'LMP-000009', value: 25.5 };

let folder;
let dataFile;
let app;
let token;

beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'inventory-test-'));
  dataFile = join(folder, 'items.json');
  app = createApp({
    dataFile,
    usersFile: join(folder, 'users.json'),
    jwtSecret: 'a-secret-used-only-by-these-tests',
    bcryptCost: 4,
  });
  token = await register('ana@example.com');
});

afterEach(() => rmSync(folder, { recursive: true, force: true }));

/** Creates an account and returns its token. */
const register = async (email) =>
  (await request(app).post('/api/auth/register').send({ email, password: PASSWORD }).expect(201)).body.token;

/** Requests sent as the logged-in user: api.get('/api/items') is a GET with the token in its header. */
const api = Object.fromEntries(
  ['get', 'post', 'put', 'delete'].map((method) => [
    method,
    (url) => request(app)[method](url).set('Authorization', `Bearer ${token}`),
  ])
);

/** Adds an item through the API and returns it. */
const add = async (item) => (await api.post('/api/items').send(item).expect(201)).body.item;
const savedItems = () => JSON.parse(readFileSync(dataFile, 'utf8'));
const names = (res) => res.body.items.map((item) => item.name);

describe('adding items', () => {
  it('returns 201, makes the id and saves the item in the JSON file', async () => {
    const res = await api.post('/api/items').send({ ...XBOX, id: 'my-id' }).expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.item).toEqual({ ...XBOX, id: expect.any(String), userId: expect.any(String) });
    expect(res.body.item.id).not.toBe('my-id');
    expect(savedItems()).toEqual([res.body.item]);
  });

  it('trims texts, writes the serial number in capitals and fills in the optional fields', async () => {
    const item = await add({ name: '  Lamp ', serialNumber: ' lmp-000001 ', value: 0 });
    expect(item).toMatchObject({ name: 'Lamp', serialNumber: 'LMP-000001', category: 'Other', purchaseDate: null });
  });

  it('reports every missing required field', async () => {
    const res = await api.post('/api/items').send({}).expect(400);
    expect(res.body.success).toBe(false);
    expect(Object.keys(res.body.errors)).toEqual(['name', 'serialNumber', 'value']);
  });

  it.each([
    ['text instead of a number', { value: '399' }, 'value', /must be a number/],
    ['a negative value', { value: -1 }, 'value', /negative/],
    ['too many decimals', { value: 1.999 }, 'value', /2 decimals/],
    ['a name that is too long', { name: 'x'.repeat(101) }, 'name', /at most 100/],
    ['a serial number with another sign', { serialNumber: 'AXB/124' }, 'serialNumber', /letters and digits/],
    ['a serial number that is too short', { serialNumber: 'X124' }, 'serialNumber', /5 to 20 characters/],
    ['a serial number with two spaces together', { serialNumber: 'AXB  124' }, 'serialNumber', /single spaces/],
    ['a date that does not exist', { purchaseDate: '2024-02-30' }, 'purchaseDate', /real date/],
    ['a date in the future', { purchaseDate: '2999-01-01' }, 'purchaseDate', /future/],
  ])('refuses %s', async (_case, change, field, message) => {
    const res = await api.post('/api/items').send({ ...XBOX, ...change }).expect(400);
    expect(Object.keys(res.body.errors)).toEqual([field]);
    expect(res.body.errors[field]).toMatch(message);
  });

  it.each(['AXB 124AXY', 'S40AZBDE4', 'LAP-004217'])('accepts the serial number %s', async (serialNumber) => {
    expect(await add({ ...XBOX, serialNumber })).toMatchObject({ serialNumber });
  });

  it('returns 409 for a duplicate serial number, also in lower case', async () => {
    await add(XBOX);
    const res = await api
      .post('/api/items')
      .send({ ...TV, serialNumber: 'xbx-000124' })
      .expect(409);
    expect(res.body.errors.serialNumber).toMatch(/already has the serial number/);
    expect(savedItems()).toHaveLength(1);
  });

  it('accepts only one of several identical requests sent at the same time', async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => api.post('/api/items').send(XBOX))
    );
    expect(responses.map((res) => res.status).sort()).toEqual([201, 409, 409, 409, 409]);
    expect(savedItems()).toHaveLength(1);
  });

  it('returns 400 for malformed JSON and 413 for a body that is too large', async () => {
    const send = (body) => api.post('/api/items').type('json').send(body);
    await send('{"name":').expect(400, { success: false, message: 'The request body is not valid JSON.' });
    await send(JSON.stringify({ name: 'x'.repeat(110_000) })).expect(413);
  });
});

describe('reading, editing and deleting one item', () => {
  it('returns one item, 404 for an unknown id and 400 for an invalid id', async () => {
    const item = await add(XBOX);
    await api.get(`/api/items/${item.id}`).expect(200, { success: true, item });
    await api.get(`/api/items/${UNKNOWN_ID}`).expect(404);
    await api.get('/api/items/abc').expect(400);
  });

  it('replaces an item and lets it keep its own serial number', async () => {
    const item = await add(XBOX);
    const res = await api.put(`/api/items/${item.id}`).send({ ...XBOX, value: 250 }).expect(200);
    expect(res.body.item).toEqual({ ...item, value: 250 });
    expect(savedItems()).toEqual([res.body.item]);
  });

  it('returns 409 when an edit takes the serial number of another item', async () => {
    await add(XBOX);
    const tv = await add(TV);
    await api
      .put(`/api/items/${tv.id}`)
      .send({ ...TV, serialNumber: XBOX.serialNumber })
      .expect(409);
    expect(savedItems()[1]).toEqual(tv);
  });

  it('returns 404 when editing or deleting an unknown item', async () => {
    await api.put(`/api/items/${UNKNOWN_ID}`).send(XBOX).expect(404);
    await api.delete(`/api/items/${UNKNOWN_ID}`).expect(404);
  });

  it('deletes an item', async () => {
    const item = await add(XBOX);
    const res = await api.delete(`/api/items/${item.id}`).expect(200);
    expect(res.body.item).toEqual(item);
    expect(savedItems()).toEqual([]);
  });
});

describe('items saved before the serial number rule', () => {
  const OLD_SERIAL = 'axb/124';

  /** Puts an old serial number straight into the file, as an earlier version of the app would have. */
  const addOldItem = async () => {
    const item = { ...(await add(XBOX)), serialNumber: OLD_SERIAL };
    writeFileSync(dataFile, JSON.stringify([item]));
    return item;
  };

  it('can be edited and keep the old number exactly as it was', async () => {
    const item = await addOldItem();
    const res = await api.put(`/api/items/${item.id}`).send({ ...item, value: 250 }).expect(200);
    expect(res.body.item).toMatchObject({ serialNumber: OLD_SERIAL, value: 250 });
  });

  it('must follow the rule as soon as the number is changed', async () => {
    const item = await addOldItem();
    const send = (serialNumber) => api.put(`/api/items/${item.id}`).send({ ...item, serialNumber });
    expect((await send('AXB/999').expect(400)).body.errors.serialNumber).toMatch(/letters and digits/);
    expect((await send('axb-000999').expect(200)).body.item.serialNumber).toBe('AXB-000999');
  });
});

describe('list, search and sorting', () => {
  it('returns an empty list when there is no data file yet', async () => {
    await api.get('/api/items').expect(200, { success: true, items: [], count: 0, totalValue: 0 });
  });

  it('returns the count and an exact total', async () => {
    await add({ ...LAMP, serialNumber: 'AAA-000001', value: 0.1 });
    await add({ ...LAMP, serialNumber: 'AAA-000002', value: 0.2 });
    const res = await api.get('/api/items').expect(200);
    expect(res.body).toMatchObject({ count: 2, totalValue: 0.3 });
  });

  it('searches in the name and the serial number, ignoring case', async () => {
    for (const item of [XBOX, TV, LAMP]) await add(item);
    expect(names(await api.get('/api/items?search=SAMSUNG'))).toEqual(['Samsung TV']);
    expect(names(await api.get('/api/items?search=lmp-'))).toEqual(['desk lamp']);
  });

  it('filters by a value range that includes both ends', async () => {
    for (const item of [XBOX, TV, LAMP]) await add(item);
    const res = await api.get('/api/items?minValue=25.5&maxValue=399');
    expect(names(res)).toEqual(['Xbox One', 'desk lamp']);
    expect(res.body.totalValue).toBe(424.5);
  });

  it.each([
    ['sort=name', ['desk lamp', 'Samsung TV', 'Xbox One']],
    ['sort=serialNumber', ['desk lamp', 'Samsung TV', 'Xbox One']],
    ['sort=value&order=desc', ['Samsung TV', 'Xbox One', 'desk lamp']],
  ])('sorts with %s', async (query, expected) => {
    for (const item of [XBOX, TV, LAMP]) await add(item);
    expect(names(await api.get(`/api/items?${query}`))).toEqual(expected);
  });

  it.each([
    ['minValue=abc', 'minValue'],
    ['minValue=500&maxValue=100', 'minValue'],
    ['sort=color', 'sort'],
    ['order=up', 'order'],
    ['search=a&search=b', 'search'],
  ])('returns 400 for ?%s', async (query, field) => {
    const res = await api.get(`/api/items?${query}`).expect(400);
    expect(Object.keys(res.body.errors)).toEqual([field]);
  });
});

describe('CSV export', () => {
  it('downloads the report with the columns from the project brief', async () => {
    await add(XBOX);
    await add(TV);
    const res = await api.get('/api/items/export.csv').expect(200);
    expect(res.headers['content-type']).toMatch(/^text\/csv/);
    expect(res.headers['content-disposition']).toBe('attachment; filename=inventory.csv');
    expect(res.text.replace('\uFEFF', '')).toBe(
      'Name,Serial Number,Value\r\nXbox One,XBX-000124,$399.00\r\nSamsung TV,STV-000040,$599.99\r\n'
    );
  });

  it('escapes commas and quotes, blocks formulas and applies the filters', async () => {
    await add(XBOX);
    await add({ name: '=1+1, "test"', serialNumber: 'TST-000001', value: 1234.5 });
    const res = await api.get('/api/items/export.csv?minValue=1000');
    expect(res.text).toContain('\r\n"\'=1+1, ""test""",TST-000001,"$1,234.50"\r\n');
    expect(res.text).not.toContain('Xbox');
  });
});

describe('server behaviour', () => {
  it('returns JSON 404 for an unknown route', async () => {
    const res = await api.get('/api/nothing').expect(404);
    expect(res.body.success).toBe(false);
  });

  it('allows only the configured frontend origin', async () => {
    const from = (origin) => api.get('/api/health').set('Origin', origin);
    const allowed = await from('http://localhost:5173');
    const other = await from('http://example.com');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('hides the details of an unexpected error and keeps the damaged file', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    writeFileSync(dataFile, 'not json');
    await api.get('/api/items').expect(500, { success: false, message: 'Unexpected server error.' });
    await api.post('/api/items').send(XBOX).expect(500);
    expect(readFileSync(dataFile, 'utf8')).toBe('not json');
    log.mockRestore();
  });
});
