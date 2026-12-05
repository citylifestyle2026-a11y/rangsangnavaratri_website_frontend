import { useEffect } from "react";

export default function CommonConfirmModal({
  open,
  message,
  title = "Please confirm",
  confirmLabel = "Confirm",
  closeLabel = "Close",
  confirmLoading = false,
  children,
  confirmDisabled = false,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !confirmLoading) onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmLoading, onClose, open]);

  if (!open) return null;
  return (
    <div
      className="commonConfirmModal__overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !confirmLoading) onClose?.();
      }}
    >
      <section
        className="commonConfirmModal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="commonConfirmModalTitle"
        aria-describedby="commonConfirmModalMessage"
      >
        <h2 id="commonConfirmModalTitle">{title}</h2>
        <p id="commonConfirmModalMessage">{message}</p>
        {children}
        <div className="commonConfirmModal__actions">
          <button type="button" className="commonConfirmModal__close" onClick={onClose} disabled={confirmLoading}>
            {closeLabel}
          </button>
          <button type="button" className="commonConfirmModal__confirm" onClick={onConfirm} disabled={confirmLoading || confirmDisabled}>
            {confirmLoading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
