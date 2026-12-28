import { useEffect, useRef } from 'react';

/**
 * Confirmation window built on the HTML <dialog> element. showModal() keeps the keyboard focus
 * inside the window and closes it with Escape.
 */
const ConfirmDialog = ({ open, title, message, confirmLabel, busy = false, error, onConfirm, onCancel }) => {
  const dialogRef = useRef(null);

  // <dialog> is opened with a method, not with a prop, so an effect keeps it in step with `open`
  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl p-6 shadow-xl backdrop:bg-slate-900/60"
      onCancel={(event) => {
        event.preventDefault(); // Escape: the parent decides, so it cannot close during a request
        if (!busy) onCancel();
      }}
    >
      <h2 id="confirm-title" className="text-lg font-semibold">
        {title}
      </h2>
      <p id="confirm-message" className="mt-2 break-words text-slate-700">
        {message}
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        {/* The focus starts on Cancel, so pressing Enter by accident deletes nothing */}
        <button type="button" className="btn" onClick={onCancel} disabled={busy} autoFocus>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Please wait...' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
