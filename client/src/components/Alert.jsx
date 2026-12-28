const STYLES = {
  error: 'border-red-300 bg-red-50 text-red-900',
  success: 'border-teal-300 bg-teal-50 text-teal-900',
};

/** A message box. role="alert" / "status" makes screen readers announce it. children can hold a button. */
const Alert = ({ type = 'error', message, children }) => (
  <div
    role={type === 'error' ? 'alert' : 'status'}
    className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm print:hidden ${STYLES[type]}`}
  >
    <span>{message}</span>
    {children}
  </div>
);

export default Alert;
