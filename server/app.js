/**
 * Builds the Express application and connects its layers:
 *   routes (HTTP) -> service (business rules) -> store (JSON file)
 * /api/auth is public; everything under /api/items needs a logged-in user.
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { createJsonStore } = require('./data/jsonStore');
const { createAuthService } = require('./services/authService');
const { createItemService } = require('./services/itemService');
const { createAuthRouter } = require('./routes/auth');
const { createItemsRouter } = require('./routes/items');
const { createRequireLogin } = require('./middleware/requireLogin');
const { notFound, errorHandler } = require('./middleware/errorHandler');

function createApp({
  dataFile,
  usersFile,
  jwtSecret,
  jwtExpiresIn = '2h',
  bcryptCost = 12, // how slow hashing a password is; the tests use a small number to run fast
  corsOrigins = ['http://localhost:5173'],
  trustProxy = 0,
}) {
  const itemService = createItemService(createJsonStore(dataFile));
  const authService = createAuthService({
    userStore: createJsonStore(usersFile),
    jwtSecret,
    jwtExpiresIn,
    bcryptCost,
  });

  const app = express();
  app.set('trust proxy', trustProxy); // online, the real address of a visitor comes from the host's proxy

  app.use(helmet()); // security headers
  // Content-Disposition is exposed so that the client can read the CSV file name
  app.use(cors({ origin: corsOrigins, exposedHeaders: ['Content-Disposition'] }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));
  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/items', createRequireLogin(authService), createItemsRouter(itemService));

  // These two stay last: unknown routes first, then every error from above
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
