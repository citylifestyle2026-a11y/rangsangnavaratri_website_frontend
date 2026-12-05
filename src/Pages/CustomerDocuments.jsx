import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaUser, FaEllipsisH, FaPaperPlane, FaPencilAlt, FaExchangeAlt, FaBan } from "react-icons/fa";
import CommonTable from "../Components/CommonTable";
import BookingDetailsCard from "../Components/BookingDetailsCard";
import BookingUserModal from "../Components/BookingUserModal";
import BookingResendModal from "../Components/BookingResendModal";
import CommonConfirmModal from "../Components/CommonConfirmModal";
import usePermissions from "../hooks/usePermissions";
import { ACCESS } from "../utilits/permissions";
import { showError, showSuccess } from "../utilits/toast";
import "../assets/CSS/ViewBooking.css";
import CommonListLayout from "../Components/CommonListLayout";
import CommonLoader from "../Components/CommonLoader";
import CommonPageHeader from "../Components/CommonPageHeader";
import { getCustomerDocuments, manageBookingPerson } from "../services/customerBookingRequestService";
import "../assets/CSS/CustomerDocuments.css";

const demoDocuments = {
  bookingReference: "DEMO01", customerName: "Sample Customer", whatsappNumber: "9876543210", eventName: "Sample Event", ticketTypeName: "Sample Pass", quantity: 3, pricePerPass: 600, totalAmount: 1800,
  people: [
    { submitted: true, name: "Sample Customer", phone: "9876543210", ticketNumber: "DEMO-01" },
    { submitted: true, name: "Sample Attendee", phone: "9876543211", ticketNumber: "DEMO-02" },
    { submitted: false },
  ],
};

const columns = [
  { key: "number", label: "#", sortable: false, render: (_, index) => index + 1 },
  { key: "photo", label: "Photo", sortable: false, render: person => (
    <span className="bookingView-avatar">
      {person.photo ? <img className="bookingView-avatarImage" src={person.photo} alt={person.name || "Attendee"} onError={event => { event.currentTarget.style.display = "none"; event.currentTarget.nextSibling.style.display = "block"; }} /> : null}
      <FaUser aria-hidden="true" style={{ color: "white", display: person.photo ? "none" : "block" }} />
    </span>
  ) },
  { key: "name", label: "Name", sortable: false, render: person => person.name || "Not submitted" },
  { key: "phone", label: "Mobile No.", sortable: false, render: person => person.phone || "Not submitted" },
  { key: "email", label: "Email Id", sortable: false, render: person => person.email || "-" },
  { key: "qr", label: "QR Code", sortable: false, render: person => person.qrImage
    ? <img className="bookingView-qrIcon" src={person.qrImage} alt={person.ticketNumber || "Ticket QR code"} />
    : "-" },
  { key: "status", label: "Status", sortable: false, render: person => person.submitted ? "Submitted" : "Awaiting details" },
];

const cancelledColumns = [
  ...columns.filter(column => column.key !== "qr" && column.key !== "status"),
  { key: "ticketNumber", label: "Ticket", sortable: false, render: person => person.ticketNumber || "-" },
  { key: "reason", label: "Cancellation Reason", sortable: false, render: person => person.cancellationReason || "Not provided" },
  { key: "date", label: "Cancelled On", sortable: false, render: person => person.cancelledAt ? new Date(person.cancelledAt).toLocaleString() : "-" },
];

export default function CustomerDocuments() {
  const { id } = useParams();
  const { allows } = usePermissions();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [target, setTarget] = useState(null);
  const [action, setAction] = useState("");
  const [form, setForm] = useState({ name: "", mobileNumber: "", email: "", reason: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");

  useEffect(() => {
    if (!photo) { setPhotoPreview(""); return undefined; }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const openAction = (person, nextAction) => {
    setTarget(person);
    setAction(nextAction);
    setPhoto(null);
    setPhotoError("");
    setForm({ name: "", mobileNumber: "", email: "", reason: "", note: "" });
  };
  const closeAction = () => { if (!busy) { setAction(""); setTarget(null); } };
  const refresh = () => setRetry(value => value + 1);
  const submitAction = async () => {
    if (!target?.id || busy) return;
    setBusy(true);
    try {
      let payload = form;
      if (action === "transfer") {
        if (!photo) { setPhotoError("Please upload the recipient's photo."); return; }
        payload = new FormData();
        payload.append("name", form.name.trim());
        payload.append("mobileNumber", form.mobileNumber);
        payload.append("email", form.email.trim());
        payload.append("profileImage", photo);
      }
      await manageBookingPerson(id, target.id, action, payload);
      showSuccess(action === "transfer" ? "Ticket transferred successfully." : "Ticket cancelled successfully.");
      setAction(""); setTarget(null); refresh();
    } catch (err) {
      showError(err.response?.data?.message || "Unable to update this ticket.");
    } finally { setBusy(false); }
  };
  const actionColumns = [...columns, { key: "actions", label: "Action", sortable: false, render: person => (
    <details className="customerDocuments__menu" onToggle={event => { if (event.currentTarget.open) { const rect = event.currentTarget.querySelector("summary").getBoundingClientRect(); event.currentTarget.style.setProperty("--menu-top", `${Math.min(rect.bottom + 6, window.innerHeight - 190)}px`); event.currentTarget.style.setProperty("--menu-right", `${Math.max(8, window.innerWidth - rect.right)}px`); } }}>
      <summary aria-label={`Actions for ${person.ticketNumber || "person"}`}><FaEllipsisH aria-hidden="true" /></summary>
      <div className="customerDocuments__menuItems">
        {[ ["resend", "Resend Ticket", FaPaperPlane], ["edit", "Edit Details", FaPencilAlt], ["transfer", "Transfer", FaExchangeAlt], ["cancel", "Cancel", FaBan] ].map(([value, label, Icon]) => (
          <button key={value} className={value === "cancel" ? "customerDocuments__menuDanger" : ""} type="button" disabled={!allows(ACCESS.bookingUpdate) || !person.id || !person.canManage} onClick={event => { event.currentTarget.closest("details").open = false; openAction(person, value); }}><Icon aria-hidden="true" /><span>{label}</span></button>
        ))}
      </div>
    </details>
  ) }];

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setData(null);
    if (import.meta.env.DEV && id === "demo") {
      setData(demoDocuments);
      setLoading(false);
      return () => controller.abort();
    }
    getCustomerDocuments(id, { signal: controller.signal })
      .then(setData)
      .catch((err) => { if (!controller.signal.aborted) setError(err.response?.status === 401 ? "Unable to verify your admin session for documents. Sign in again or check that the documents API is deployed." : err.response?.data?.message || "Unable to load customer documents."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, retry]);

  return (
    <CommonListLayout pageClassName="customerDocuments" contentClassName="bookingView-wrapper" headerTitle="Customer Documents">
      <CommonPageHeader
        containerClassName="bookingView-header"
        title="Customer Documents"
        breadcrumb={<div className="bookingView-breadcrumb"><Link to="/dashboard" className="appBreadcrumbLink">Dashboard</Link><span> - </span><span className="bookingView-breadcrumbActive">Customer Documents</span></div>}
      />
      <Link className="bookingView-backLink" to="/booking-list">? Back to Booking List</Link>
      {loading && <CommonLoader message="Loading customer documents..." wrapperClassName="customerDocuments__state" />}
      {error && <div className="customerDocuments__state" role="alert"><p>{error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Try again</button></div>}
      {data && <>
        {import.meta.env.DEV && id === "demo" && <div className="customerDocuments__demo">Demo preview · Sample data for testing</div>}
        <div className="bookingView-content">
          <BookingDetailsCard remainingQuantity={data.remainingQuantity} booking={{
            customerBookingReference: data.bookingReference,
            name: data.customerName,
            mobileNumber: data.whatsappNumber,
            email: data.email,
            eventId: { title: data.eventName },
            ticketTypeId: { ticketName: data.ticketTypeName, amount: data.pricePerPass },
            quantity: data.quantity,
            discount: data.discount,
            amount: data.totalAmount,
            remark: data.remark || data.bookingReference,
          }} />
          <div className="customerDocuments__tables">
          <div className="bookingView-membersCard">
            <h2 className="customerDocuments__tableHeading">Active members</h2>
            <div className="bookingView-tableWrap">
              <CommonTable columns={actionColumns} data={data.people} rowKey={(_, index) => index} tableClassName="bookingView-table" emptyMessage="No attendees found." />
            </div>
          </div>
          {data.cancelledPeople?.length > 0 && <div className="bookingView-membersCard customerDocuments__cancelled">
            <h2 className="customerDocuments__tableHeading">Cancelled members</h2>
            <div className="bookingView-tableWrap">
              <CommonTable columns={cancelledColumns} data={data.cancelledPeople} rowKey={person => person.id} tableClassName="bookingView-table" />
            </div>
          </div>}
          </div>
        </div>
      </>}
      {action === "edit" && <BookingUserModal ticketId={target.id} onClose={closeAction} onSuccess={refresh} />}
      {action === "resend" && <BookingResendModal ticketId={target.id} mobileNumber={data?.whatsappNumber} onClose={closeAction} />}
      {(action === "cancel" || action === "transfer") && <CommonConfirmModal open title={action === "cancel" ? "Cancel pass" : "Transfer ticket"} message={`Ticket: ${target?.ticketNumber || "-"}`} confirmLabel={action === "cancel" ? "Cancel Pass" : "Transfer Ticket"} confirmLoading={busy} onConfirm={submitAction} onClose={closeAction} confirmDisabled={action === "cancel" ? !form.reason || (form.reason === "Other" && !form.note.trim()) : !form.name.trim() || !/^[6-9]\d{9}$/.test(form.mobileNumber) || !photo}>
        {action === "cancel" ? <>
          <label className="customerDocuments__field">Reason<select value={form.reason} onChange={event => setForm({ ...form, reason: event.target.value })}><option value="">Select a reason</option>{["Plans changed", "Unable to attend", "Booked by mistake", "Other"].map(reason => <option key={reason}>{reason}</option>)}</select></label>
          {form.reason === "Other" && <label className="customerDocuments__field">Your reason<textarea maxLength={250} value={form.note} onChange={event => setForm({ ...form, note: event.target.value })} /></label>}
        </> : <>
          <label className="customerDocuments__field">Recipient name<input value={form.name} maxLength={100} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
          <label className="customerDocuments__field">Recipient mobile number<input value={form.mobileNumber} inputMode="numeric" maxLength={10} onChange={event => setForm({ ...form, mobileNumber: event.target.value.replace(/\D/g, "") })} /></label>
          <label className="customerDocuments__field">Recipient photo <span>(required)</span><input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={event => {
            const file = event.target.files?.[0];
            if (!file) { setPhoto(null); return; }
            if (!["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"].includes(file.type) || file.size > 5 * 1024 * 1024) {
              setPhoto(null); setPhotoError("Choose a JPG, PNG, WEBP or HEIC image up to 5 MB."); return;
            }
            setPhotoError(""); setPhoto(file);
          }} /></label>
          {photoError && <p role="alert">{photoError}</p>}
          {photoPreview && <img className="customerDocuments__transferPreview" src={photoPreview} alt="Recipient photo preview" />}
          <label className="customerDocuments__field">Email (optional)<input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label>
        </>}
      </CommonConfirmModal>}
    </CommonListLayout>
  );
}
