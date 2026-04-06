type ConfirmProps = {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirming?: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
};

export default function Confirm({
  open,
  title = "Confirm",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirming = false,
  onCancel,
  onConfirm,
}: ConfirmProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="_feed_modal_backdrop" onClick={onCancel}>
      <div className="_feed_modal _feed_modal_small" onClick={(event) => event.stopPropagation()}>
        <div className="_feed_modal_header">
          <h4 className="_feed_modal_title">{title}</h4>
          <button type="button" className="_feed_modal_close" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>
        <div className="_feed_modal_body">
          <p className="_feed_modal_message">{message}</p>
          <div className="_feed_modal_actions">
            <button type="button" className="_feed_modal_btn _feed_modal_btn_muted" disabled={confirming} onClick={onCancel}>
              {cancelLabel}
            </button>
            <button type="button" className="_feed_modal_btn _feed_modal_btn_danger" disabled={confirming} onClick={() => void onConfirm()}>
              {confirming ? "Please wait..." : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
