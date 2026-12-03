import "../assets/CSS/DeleteConfirmModal.css";

export default function DeleteConfirmModal({
  itemName,
  onClose,
  onDelete,
  // Optional — lets this same confirmation modal be reused for other
  // entity types (e.g. "admin" from Pages/Admin.jsx) without changing
  // its existing behavior for Staff Management, which never passes this
  // prop and keeps getting "staff" exactly as before.
  entityLabel = "staff",
}) {
  return (
    <div className="confirmDelete__overlay" onClick={onClose}>
      <div className="confirmDelete__container" onClick={(e) => e.stopPropagation()}>
        <div className="confirmDelete__iconWrap">
          <svg
            className="confirmDelete__icon"
            viewBox="0 0 70 70"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="35"
              cy="35"
              r="31"
              fill="none"
              stroke="#f2c744"
              strokeWidth="4"
            />
            <rect x="32.5" y="18" width="5" height="24" rx="2.5" fill="#f2c744" />
            <circle cx="35" cy="50" r="3" fill="#f2c744" />
          </svg>
        </div>

        <h2 className="confirmDelete__title">Are you sure!</h2>

        <p className="confirmDelete__message" style={{ color: "#1b2a4e" }}>
          you want to delete  <span className="confirmDelete__highlight" style={{ color: "#e0331e" }}>
            {itemName}
          </span>{" "} {entityLabel}?
        </p>
         
        <button type="button" className="confirmDelete__okayBtn" onClick={onDelete}>
          Okay
        </button>
      </div>
    </div>
  );
}
