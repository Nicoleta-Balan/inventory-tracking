import { useState } from 'react';
import { FileText, Package, Search } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Field from '../components/Field';
import { useAuth } from '../context/useAuth';
import { getErrorMessage } from '../services/itemsApi';
import { EMPTY_CREDENTIALS, validateCredentials } from '../utils/credentials';

const BENEFITS = [
  { Icon: Package, text: 'Every item with its serial number and value' },
  { Icon: Search, text: 'Find anything by name, serial number or value' },
  { Icon: FileText, text: 'A report to print or open in Excel' },
];

/** The login page, and with isNewAccount the page that creates an account: the same form plus one field */
const LoginPage = ({ isNewAccount = false }) => {
  const { user, notice, login, register } = useAuth();
  const [form, setForm] = useState(EMPTY_CREDENTIALS);
  const [errors, setErrors] = useState({}); // { field: message }
  const [formError, setFormError] = useState(null); // e.g. wrong password, no connection
  const [sending, setSending] = useState(false);

  // After a successful login `user` is set, so this line opens the items page
  if (user) return <Navigate to="/" replace />;

  const title = isNewAccount ? 'Create an account' : 'Log in';

  const handleChange = ({ target: { name, value } }) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  /** Shows the messages and moves the focus to the first field with a mistake */
  const showErrors = (found) => {
    setErrors(found);
    const first = Object.keys(EMPTY_CREDENTIALS).find((name) => found[name]);
    if (first) document.getElementById(first).focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError(null);

    const found = validateCredentials(form, isNewAccount);
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }

    setSending(true);
    try {
      const credentials = { email: form.email.trim(), password: form.password };
      await (isNewAccount ? register(credentials) : login(credentials));
    } catch (err) {
      const serverErrors = err.response?.data?.errors; // e.g. the email already has an account
      if (serverErrors) showErrors(serverErrors);
      else setFormError(getErrorMessage(err, 'Something went wrong. Try again.'));
      setSending(false);
    }
  };

  const fieldProps = (name) => ({ name, value: form[name], onChange: handleChange, error: errors[name], required: true });

  return (
    <div className="card mx-auto grid max-w-md overflow-hidden md:max-w-4xl md:grid-cols-2">
      <section className="hidden flex-col justify-center gap-6 bg-teal-900 p-10 text-white md:flex">
        <p className="text-2xl font-semibold tracking-tight">Know what you own and what it is worth.</p>
        <ul className="grid gap-4">
          {BENEFITS.map(({ Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-teal-50">
              <Icon className="size-5 shrink-0" />
              {text}
            </li>
          ))}
        </ul>
      </section>
      <div className="p-6 sm:p-10">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">{title}</h1>
        {notice && !formError && <Alert message={notice} />}
        {formError && <Alert message={formError} />}
        <form noValidate onSubmit={handleSubmit} className="grid gap-5">
          <Field label="Email" type="email" autoComplete="email" {...fieldProps('email')} />
          <Field
            label="Password"
            type="password"
            autoComplete={isNewAccount ? 'new-password' : 'current-password'}
            hint={isNewAccount ? 'At least 8 characters.' : undefined}
            {...fieldProps('password')}
          />
          {isNewAccount && (
            <Field label="Repeat password" type="password" autoComplete="new-password" {...fieldProps('repeatPassword')} />
          )}
          <button type="submit" className="btn btn-primary" disabled={sending}>
            {sending ? 'Please wait...' : title}
          </button>
        </form>
        <p className="mt-4 text-sm text-slate-700">
          {isNewAccount ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={isNewAccount ? '/login' : '/register'} className="link">
            {isNewAccount ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
