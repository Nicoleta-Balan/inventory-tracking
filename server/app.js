/**
 * Builds the Express application and connects its layers:
 *   routes (HTTP) -> service (business rules) -> store (JSON file)
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { createItemStore } = require('./data/itemStore');
const { createItemService } = require('./services/itemService');
const { createItemsRouter } = require('./routes/items');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function createApp({ dataFile, corsOrigins = ['http://localhost:5173'] }) {
  const store = createItemStore(dataFile);
  const itemService = createItemService(store);

  const app = express();

  app.use(helmet()); // security headers
  // Content-Disposition is exposed so that the client can read the CSV file name
  app.use(cors({ origin: corsOrigins, exposedHeaders: ['Content-Disposition'] }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));
  app.use('/api/items', createItemsRouter(itemService));

  // These two stay last: unknown routes first, then every error from above
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
