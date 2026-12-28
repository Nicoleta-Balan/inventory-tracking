/**
 * Entry point: reads the configuration, builds the app and starts listening.
 * The app itself is in app.js, so the tests can use it without opening a port.
 */
const path = require('node:path');

require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.resolve(__dirname, process.env.DATA_FILE || './data/items.json');
const USERS_FILE = path.join(path.dirname(DATA_FILE), 'users.json'); // always next to the items
const JWT_SECRET = process.env.JWT_SECRET ?? '';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2h';
const TRUST_PROXY = Number(process.env.TRUST_PROXY || 0);
const CORS_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

// Whoever knows this key can make tokens for any account, so there is no default value
if (JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is missing from server/.env or is shorter than 32 characters. Make one with:');
  console.error(`  node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`);
  process.exit(1);
}

const app = createApp({
  dataFile: DATA_FILE,
  usersFile: USERS_FILE,
  jwtSecret: JWT_SECRET,
  jwtExpiresIn: JWT_EXPIRES_IN,
  corsOrigins: CORS_ORIGINS,
  trustProxy: TRUST_PROXY,
});

app.listen(PORT, (error) => {
  if (error) {
    console.error(`The server could not start on port ${PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Inventory API running at http://localhost:${PORT}`);
});
