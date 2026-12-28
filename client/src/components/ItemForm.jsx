import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_SUGGESTIONS } from '../config';
import { getErrorMessage } from '../services/itemsApi';
import { EMPTY_FORM, formToItem, today, validateItemForm } from '../utils/itemForm';
import Alert from './Alert';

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

/**
 * Form for adding and editing an item. onSave(item) sends the request and may throw an axios error;
 * the form then shows the server's message next to the right field.
 */
const ItemForm = ({ initialForm = EMPTY_FORM, submitLabel, onSave }) => {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({}); // { field: message }, from the browser or from the server
  const [formError, setFormError] = useState(null); // a problem that belongs to no field, e.g. no connection
  const [saving, setSaving] = useState(false);

  const handleChange = ({ target: { name, value } }) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined })); // the message goes away while correcting
  };

  /** Shows the messages and moves the focus to the first field with a mistake */
  const showErrors = (found) => {
    setErrors(found);
    const first = Object.keys(EMPTY_FORM).find((name) => found[name]);
    if (first) document.getElementById(first).focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError(null);

    const found = validateItemForm(form);
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }

    setSaving(true);
    try {
      await onSave(formToItem(form));
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      if (status === 409) {
        showErrors({ serialNumber: data?.message ?? 'Another item already has this serial number.' });
      } else if (status === 400 && data?.errors) {
        showErrors(data.errors);
        setFormError(data.message);
      } else {
        setFormError(getErrorMessage(err, 'The item could not be saved.'));
      }
      setSaving(false);
    }
  };

  // The properties that every field needs
  const fieldProps = (name) => ({ name, value: form[name], onChange: handleChange, error: errors[name] });

  return (
    // noValidate turns off the browser's own pop-up messages, because we show ours under each field
    <form noValidate onSubmit={handleSubmit} className="max-w-2xl rounded-lg border border-slate-200 bg-white p-4 sm:p-6">
      {formError && <Alert message={formError} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Name" required {...fieldProps('name')} />
        </div>
        <Field label="Serial number" required hint="Must be different for every item." {...fieldProps('serialNumber')} />
        <Field label="Estimated value ($)" required hint="For example 399.99" inputMode="decimal" {...fieldProps('value')} />
        <Field label="Category" hint="Pick one or type your own. Empty means Other." list="categories" {...fieldProps('category')} />
        <Field label="Purchase date" type="date" max={today()} {...fieldProps('purchaseDate')} />
      </div>
      <datalist id="categories">
        {CATEGORY_SUGGESTIONS.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>
      <div className="mt-6 flex justify-end gap-3">
        <Link to="/" className="btn">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default ItemForm;
