import { useState } from "react";
import { DateRange } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import "../assets/CSS/Booking.css";

// One field for a date range, with a calendar popup (Cancel / Apply).
// Uses the same classes as the Booking page's date filter so both look
// identical.
//
//   <DateRangeFilter
//     fromDate="2026-10-30" toDate="2026-11-28"   // "YYYY-MM-DD", or "" for none
//     onApply={(from, to) => ...}                 // both "YYYY-MM-DD"
//   />

// Local-time "YYYY-MM-DD" (toISOString would shift the day in IST).
const toKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const fromKey = (key) => {
  if (!key) return null;
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// Same display format as the Booking filter: 2026/10/30
const show = (date) => toKey(date).replace(/-/g, "/");

// align="right": the popup lines up with the field's right edge and opens
// towards the left. Use it for a field in the right-hand column, otherwise
// the calendar runs off the screen.
export default function DateRangeFilter({
  fromDate,
  toDate,
  onApply,
  placeholder = "Select Date Range",
  align = "left",
}) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState([{ startDate: new Date(), endDate: new Date(), key: "selection" }]);

  const start = fromKey(fromDate);
  const end = fromKey(toDate);
  const label = start && end ? `${show(start)} - ${show(end)}` : "";

  const openPicker = () => {
    setRange([{ startDate: start || new Date(), endDate: end || new Date(), key: "selection" }]);
    setOpen(true);
  };

  return (
    <div className="bookingPage-dateWrap">
      <input
        type="text"
        readOnly
        className="bookingPage-filterInput"
        placeholder={placeholder}
        value={label}
        onClick={openPicker}
      />

      {open && (
        <>
          <div className="bookingPage-dateOverlay" onClick={() => setOpen(false)} />

          <div className={`bookingPage-datePopup ${align === "right" ? "bookingPage-datePopup--right" : ""}`}>
            <DateRange
              ranges={range}
              onChange={(item) => setRange([item.selection])}
              months={2}
              direction="horizontal"
              showDateDisplay={false}
              rangeColors={["#2563eb"]}
            />

            <div className="bookingPage-dateFooter">
              <button type="button" className="cancelBtn" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="applyBtn"
                onClick={() => {
                  onApply(toKey(range[0].startDate), toKey(range[0].endDate));
                  setOpen(false);
                }}
              >
                Apply
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
