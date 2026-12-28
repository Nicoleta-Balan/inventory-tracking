/**
 * Entry point: reads the configuration, builds the app and starts listening.
 * The app itself is in app.js, so the tests can use it without opening a port.
 */
const path = require('node:path');

require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.resolve(__dirname, process.env.DATA_FILE || './data/items.json');
const CORS_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

const app = createApp({ dataFile: DATA_FILE, corsOrigins: CORS_ORIGINS });

app.listen(PORT, (error) => {
  if (error) {
    console.error(`The server could not start on port ${PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Inventory API running at http://localhost:${PORT}`);
});
