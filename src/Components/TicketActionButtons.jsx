import { FaBan, FaDownload, FaExchangeAlt, FaSpinner } from "react-icons/fa";

export default function TicketActionButtons({
  ticketLabel = "",
  onTransfer,
  onCancel,
  onDownload,
  transferDisabled = false,
  cancelDisabled = false,
  downloadDisabled = false,
  downloadLoading = false,
}) {
  const label = ticketLabel ? ` for ticket ${ticketLabel}` : "";
  return (
    <div className="ticketCardActions" role="group" aria-label="Ticket actions">
      <button type="button" className="ticketTransfer" onClick={onTransfer} disabled={transferDisabled} aria-label={`Transfer${label}`}>
        <FaExchangeAlt aria-hidden="true" />
        <span>Transfer</span>
      </button>
      <button type="button" className="ticketCancel" onClick={onCancel} disabled={cancelDisabled} aria-label={`Cancel${label}`}>
        <FaBan aria-hidden="true" />
        <span>Cancel</span>
      </button>
      <button type="button" className="ticketDownload" onClick={onDownload} disabled={downloadDisabled} aria-label={`Download${label}`}>
        {downloadLoading ? <FaSpinner className="ticketDownload__spinner" aria-hidden="true" /> : <FaDownload aria-hidden="true" />}
        <span>{downloadLoading ? "Downloading..." : "Download"}</span>
      </button>
    </div>
  );
}
