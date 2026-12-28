/** Tests for accounts, tokens and separate inventories. Like items.test.js, every test gets its own files. */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');
const { createApp } = require('../app.js');

const SECRET = 'a-secret-used-only-by-these-tests';
const ANA = { email: 'ana@example.com', password: 'correct horse' };
const DAN = { email: 'dan@example.com', password: 'battery staple' };
const XBOX = { name: 'Xbox One', serialNumber: 'XBX-000124', value: 399 };

let folder;
let app;

const makeApp = () =>
  createApp({
    dataFile: join(folder, 'items.json'),
    usersFile: join(folder, 'users.json'),
    jwtSecret: SECRET,
    bcryptCost: 4,
  });

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'inventory-auth-test-'));
  app = makeApp();
});

afterEach(() => rmSync(folder, { recursive: true, force: true }));

const register = (user) => request(app).post('/api/auth/register').send(user);
const login = (user) => request(app).post('/api/auth/login').send(user);
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

describe('register', () => {
  it('returns a token and saves only a bcrypt hash of the password', async () => {
    const res = await register({ ...ANA, email: ' Ana@Example.com ' }).expect(201);
    expect(res.body.user).toEqual({ id: expect.any(String), email: ANA.email });
    expect(res.body.token).toEqual(expect.any(String));

    const file = readFileSync(join(folder, 'users.json'), 'utf8');
    expect(JSON.parse(file)[0].passwordHash).toMatch(/^\$2b\$/);
    expect(file).not.toContain(ANA.password);
    expect(JSON.stringify(res.body)).not.toContain('$2b$');
  });

  it('refuses an email that already has an account, also when both requests arrive together', async () => {
    const responses = await Promise.all([register(ANA), register(ANA)]);
    expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
  });

  it.each([
    ['no data', undefined, ['email', 'password']],
    ['an invalid email', { ...ANA, email: 'ana' }, ['email']],
    ['a short password', { ...ANA, password: '1234567' }, ['password']],
    ['a password over 72 bytes', { ...ANA, password: 'x'.repeat(73) }, ['password']],
    ['an object instead of text', { ...ANA, email: { $ne: null } }, ['email']],
  ])('refuses %s', async (_case, body, fields) => {
    const res = await register(body).expect(400);
    expect(Object.keys(res.body.errors)).toEqual(fields);
  });
});

describe('login', () => {
  it('returns a token that opens the item routes', async () => {
    await register(ANA);
    const { body } = await login(ANA).expect(200);
    await request(app).get('/api/items').set(bearer(body.token)).expect(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await register(ANA);
    const wrongPassword = await login({ ...ANA, password: 'wrong password' }).expect(401);
    const unknownEmail = await login(DAN).expect(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('blocks an address after 10 failed attempts', async () => {
    for (let i = 0; i < 10; i += 1) await login(ANA).expect(401);
    const res = await login(ANA).expect(429);
    expect(res.body.message).toMatch(/Too many failed attempts/);
  });
});

describe('protected item routes', () => {
  it.each([
    ['get', '/api/items'],
    ['get', '/api/items/export.csv'],
    ['get', '/api/items/00000000-0000-4000-8000-000000000000'],
    ['post', '/api/items'],
    ['put', '/api/items/00000000-0000-4000-8000-000000000000'],
    ['delete', '/api/items/00000000-0000-4000-8000-000000000000'],
  ])('%s %s returns 401 without a token', async (method, url) => {
    const res = await request(app)[method](url).expect(401);
    expect(res.body).toEqual({ success: false, message: 'Log in first.' });
  });

  it('refuses expired, forged and unsigned tokens, and tokens of deleted accounts', async () => {
    const { id } = (await register(ANA)).body.user;
    const tokens = [
      jwt.sign({ sub: id }, SECRET, { expiresIn: -1 }),
      jwt.sign({ sub: id }, 'a-different-secret-made-by-an-attacker'),
      jwt.sign({ sub: id }, null, { algorithm: 'none' }),
      jwt.sign({ sub: 'deleted-account' }, SECRET),
    ];
    for (const token of tokens) await request(app).get('/api/items').set(bearer(token)).expect(401);
  });
});

describe('separate inventories', () => {
  it('shows users only their own items and returns 403 for the items of others', async () => {
    const ana = bearer((await register(ANA)).body.token);
    const dan = bearer((await register(DAN)).body.token);
    const { item } = (await request(app).post('/api/items').set(ana).send(XBOX).expect(201)).body;
    const url = `/api/items/${item.id}`;

    const list = await request(app).get('/api/items').set(dan).expect(200);
    expect(list.body).toMatchObject({ items: [], count: 0, totalValue: 0 });
    expect((await request(app).get('/api/items/export.csv').set(dan)).text).not.toContain('Xbox');

    await request(app).get(url).set(dan).expect(403);
    await request(app).put(url).set(dan).send({ ...XBOX, value: 1 }).expect(403);
    await request(app).delete(url).set(dan).expect(403);
    await request(app).get(url).set(ana).expect(200, { success: true, item });
  });

  it('ignores a userId sent by the client, and lets two users have the same serial number', async () => {
    const ana = (await register(ANA)).body;
    const dan = (await register(DAN)).body;
    await request(app).post('/api/items').set(bearer(ana.token)).send(XBOX).expect(201);
    const res = await request(app)
      .post('/api/items')
      .set(bearer(dan.token))
      .send({ ...XBOX, userId: ana.user.id })
      .expect(201);
    expect(res.body.item.userId).toBe(dan.user.id);
  });
});
