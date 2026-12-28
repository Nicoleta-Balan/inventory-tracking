/**
 * Protects the routes that come after it. The client must send the header
 *   Authorization: Bearer <token>
 * Without a valid token the request stops here with 401.
 */
const { HttpError } = require('../utils/HttpError');

function createRequireLogin(authService) {
  return async function requireLogin(req, res, next) {
    res.set('WWW-Authenticate', 'Bearer'); // tells the client which kind of login is expected
    const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Log in first.');

    res.locals.user = await authService.getUserByToken(token);
    res.removeHeader('WWW-Authenticate');
    next();
  };
}

module.exports = { createRequireLogin };
