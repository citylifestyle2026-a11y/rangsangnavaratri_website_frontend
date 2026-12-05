export default function CustomerBookingCard({
  className = "",
  title,
  subtitle,
  details = [],
  qrImage,
  status,
  statusClassName = "",
  notice,
  actions,
}) {
  return (
    <article className={`ticketCard ${className}`.trim()}>
      <div className="ticketCardMain">
        {qrImage && <img className="ticketQr" src={qrImage} alt="Ticket QR code" />}
        <div className="ticketCardMain__content">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
          {details.filter(Boolean).map((detail, index) => <p key={`${index}-${detail}`}>{detail}</p>)}
          {status && <span className={`ticketStatus ${statusClassName}`.trim()}>{status}</span>}
        </div>
      </div>
      {(notice || actions) && (
        <div className="ticketCardSide">
          {notice && <p className="ticketRequestNotice">{notice}</p>}
          {actions}
        </div>
      )}
    </article>
  );
}
