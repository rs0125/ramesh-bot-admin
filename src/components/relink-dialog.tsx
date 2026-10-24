'use client';
/** Confirms replacement of a saved WhatsApp connection before requesting a fresh QR. */
import { useEffect, useRef } from 'react';
import { Icon } from './icon';

export function RelinkDialog({
  open,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) element?.showModal();
    else if (!open && element?.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="confirmation-dialog"
      aria-labelledby="relink-title"
      aria-describedby="relink-description"
      onCancel={onCancel}
    >
      <span className="empty-icon">
        <Icon name="phone" />
      </span>
      <h2 id="relink-title">Relink WhatsApp?</h2>
      <p id="relink-description">
        Ramesh will back up and replace its saved WhatsApp connection. Have the phone for the same
        WhatsApp account ready to scan a new QR code. Your inbox and settings are kept.
      </p>
      <div className="dialog-actions">
        <button className="button secondary" autoFocus onClick={onCancel}>
          Cancel
        </button>
        <button className="button primary" onClick={onConfirm}>
          Get a new QR code
        </button>
      </div>
    </dialog>
  );
}
