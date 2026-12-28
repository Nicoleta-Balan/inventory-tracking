/** Rules of the login and register forms. They repeat the server's rules, like itemForm.js does for items. */
export const EMPTY_CREDENTIALS = { email: '', password: '', repeatPassword: '' };

/** Returns { field: message } for every mistake; {} means the form is valid. */
export const validateCredentials = ({ email, password, repeatPassword }, isNewAccount) => {
  const errors = {};

  if (!email.trim()) errors.email = 'Enter your email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter the email like name@example.com.';

  if (!password) errors.password = 'Enter your password.';
  else if (password.length < 8) errors.password = 'The password must have at least 8 characters.';

  if (isNewAccount && password !== repeatPassword) errors.repeatPassword = 'The two passwords are not the same.';

  return errors;
};
