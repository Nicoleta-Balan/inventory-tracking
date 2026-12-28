/** Rules for the email and password, used by both register and login. */
const MAX_EMAIL = 254;
const MIN_PASSWORD = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after 72 bytes

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailError(email) {
  if (email === '') return 'Email is required.';
  if (email.length > MAX_EMAIL || !EMAIL_PATTERN.test(email)) {
    return 'Email must look like name@example.com.';
  }
  return null;
}

function passwordError(password) {
  if (password === '') return 'Password is required.';
  if (password.length < MIN_PASSWORD) return `Password must have at least ${MIN_PASSWORD} characters.`;
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) return 'Password is too long.';
  return null;
}

/** Anything that is not text counts as missing. The password is never trimmed or changed. */
function checkCredentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  const messages = { email: emailError(email), password: passwordError(password) };
  const errors = Object.fromEntries(Object.entries(messages).filter(([, message]) => message));
  return { errors, credentials: { email, password } };
}

module.exports = { checkCredentials };
