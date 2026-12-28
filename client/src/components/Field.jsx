/** Label, input, and either a hint or an error under it */
const Field = ({ name, label, hint, error, ...inputProps }) => (
  <div>
    <label htmlFor={name} className="mb-1 block text-sm font-medium">
      {label}
      {!inputProps.required && <span className="font-normal text-slate-600"> (optional)</span>}
    </label>
    <input
      id={name}
      name={name}
      aria-invalid={error ? true : undefined}
      aria-describedby={error || hint ? `${name}-help` : undefined}
      className="input"
      {...inputProps}
    />
    {(error || hint) && (
      <p id={`${name}-help`} className={`mt-1 text-sm ${error ? 'text-red-800' : 'text-slate-600'}`}>
        {error || hint}
      </p>
    )}
  </div>
);

export default Field;
