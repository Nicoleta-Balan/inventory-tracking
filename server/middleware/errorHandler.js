const { HttpError } = require('../utils/HttpError');

/** Runs when no route matched the request. */
function notFound(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.path}`));
}

/**
 * Centralised error handling. Express recognises it by its four parameters.
 * Express 5 also sends here the errors thrown inside async route handlers.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Errors raised by express.json()
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'The request body is not valid JSON.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'The request body is larger than 100 KB.' });
  }

  // Expected errors: ours (HttpError) or 4xx errors from Express
  if (err.status >= 400 && err.status < 500) {
    const body = { success: false, message: err.message };
    if (err.errors) body.errors = err.errors;
    return res.status(err.status).json(body);
  }

  // Anything else is a bug or a disk problem: log the details, hide them from the client
  console.error(err);
  return res.status(500).json({ success: false, message: 'Unexpected server error.' });
}

module.exports = { notFound, errorHandler };
