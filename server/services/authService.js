/**
 * Accounts: register, log in, and check the token that proves who is asking.
 *   bcrypt - turns a password into a hash that cannot be turned back into the password
 *   JWT    - a signed text ("token") that says which user logged in and until when it is valid
 */
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { HttpError } = require('../utils/HttpError');

/** What the client may see about a user: never the password hash. */
const toPublicUser = ({ id, email }) => ({ id, email });

function createAuthService({ userStore, jwtSecret, jwtExpiresIn, bcryptCost }) {
  // Compared when the email is unknown, so that answer takes as long as one for a wrong password
  const DUMMY_HASH = bcrypt.hashSync('no account has this password', bcryptCost);

  /** The token holds only the user id (sub). Anyone can read a token, but not change it. */
  function createSession(user) {
    const token = jwt.sign({ sub: user.id }, jwtSecret, { algorithm: 'HS256', expiresIn: jwtExpiresIn });
    return { token, user: toPublicUser(user) };
  }

  return {
    async register({ email, password }) {
      const passwordHash = await bcrypt.hash(password, bcryptCost);
      const user = await userStore.change((users) => {
        if (users.some((existing) => existing.email === email)) {
          const message = 'An account with this email already exists.';
          throw new HttpError(409, message, { email: message });
        }
        const newUser = { id: randomUUID(), email, passwordHash };
        users.push(newUser);
        return newUser;
      });
      return createSession(user);
    },

    async login({ email, password }) {
      const users = await userStore.readAll();
      const user = users.find((existing) => existing.email === email);
      const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
      // One message for both cases, so nobody can find out which emails have an account
      if (!user || !passwordOk) throw new HttpError(401, 'Wrong email or password.');
      return createSession(user);
    },

    /** Returns the user a token belongs to, or throws 401. */
    async getUserByToken(token) {
      let payload;
      try {
        payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
      } catch {
        throw new HttpError(401, 'Your session is not valid or has expired. Log in again.');
      }
      const users = await userStore.readAll();
      const user = users.find((existing) => existing.id === payload.sub);
      if (!user) throw new HttpError(401, 'This account no longer exists.');
      return toPublicUser(user);
    },
  };
}

module.exports = { createAuthService };
