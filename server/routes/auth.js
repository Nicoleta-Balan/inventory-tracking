/** Routes under /api/auth. They are public: this is where a user gets a token. */
const express = require('express');
const { rateLimit } = require('express-rate-limit');

const { validateCredentials } = require('../middleware/validate');

const MAX_FAILURES = 10;

function createAuthRouter(authService) {
  const router = express.Router();

  // Stops password guessing: 10 failed requests in 15 minutes from one address. Successes do not count.
  router.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: MAX_FAILURES,
      skipSuccessfulRequests: true,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { success: false, message: 'Too many failed attempts. Try again in 15 minutes.' },
    })
  );

  router.post('/register', validateCredentials, async (req, res) => {
    const session = await authService.register(res.locals.credentials);
    res.status(201).json({ success: true, message: 'Account created.', ...session });
  });

  router.post('/login', validateCredentials, async (req, res) => {
    const session = await authService.login(res.locals.credentials);
    res.json({ success: true, ...session });
  });

  return router;
}

module.exports = { createAuthRouter };
