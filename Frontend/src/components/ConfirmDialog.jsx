export default function ConfirmDialog({ open, title = 'Are you sure?', message, onConfirm, onCancel }) {
  if (!open) return null
  return <div className="dialog-backdrop" role="presentation"><div className="dialog" role="dialog" aria-modal="true"><h2>{title}</h2><p>{message}</p><div className="dialog-actions"><button className="secondary-button" onClick={onCancel}>Cancel</button><button className="danger-button" onClick={onConfirm}>Confirm</button></div></div></div>
}
