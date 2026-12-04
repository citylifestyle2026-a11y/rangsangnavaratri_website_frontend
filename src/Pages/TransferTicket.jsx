import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { FaCheck, FaImage, FaSpinner, FaUser } from "react-icons/fa";
import customerApi from "../api/customerApi";
import SiteHeader from "../Components/Home/SiteHeader";
import "../assets/CSS/TransferTicket.css";

const NAME_PATTERN = /^[A-Za-z .'-]{2,100}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_PATTERN = /^[6-9]\d{9}$/;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const initialForm = { name: "", mobileNumber: "", email: "", profileImage: null };

const validate = (form) => {
  const errors = {};
  if (!NAME_PATTERN.test(form.name.trim())) errors.name = "Enter a valid full name.";
  if (!MOBILE_PATTERN.test(form.mobileNumber)) errors.mobileNumber = "Enter a valid 10-digit WhatsApp number.";
  if (!form.profileImage) errors.profileImage = "A face picture is required.";
  if (form.email && !EMAIL_PATTERN.test(form.email.trim())) errors.email = "Enter a valid email address.";
  return errors;
};

export default function TransferTicket() {
  const { ticketId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const ticket = state?.ticket;
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [confirmed, setConfirmed] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  useEffect(() => {
    if (!success) return undefined;
    const timer = window.setTimeout(() => navigate("/my-tickets", { replace: true }), 2800);
    return () => window.clearTimeout(timer);
  }, [navigate, success]);
  if (!ticket || ticket._id !== ticketId) return <Navigate to="/my-tickets" replace />;

  const formErrors = validate(form);
  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value })); setServerError("");
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const choosePhoto = (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setErrors((current) => ({ ...current, profileImage: "Use a JPG, PNG, WEBP, or HEIC image." }));
    if (file.size > MAX_IMAGE_SIZE) return setErrors((current) => ({ ...current, profileImage: "The image must be 5 MB or smaller." }));
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file)); updateField("profileImage", file);
  };
  const submit = async (event) => {
    event.preventDefault(); const nextErrors = validate(form);
    if (Object.keys(nextErrors).length || !confirmed) { setErrors(nextErrors); if (!confirmed) setServerError("Please confirm the transfer before continuing."); return; }
    if (submittedRef.current) return;
    submittedRef.current = true; setSubmitting(true); setServerError("");
    try {
      if (ticket.isTransferDemo && import.meta.env.DEV) {
        await new Promise((resolve) => window.setTimeout(resolve, 800));
        setSuccess(true);
        return;
      }
      const payload = new FormData();
      payload.append("name", form.name.trim()); payload.append("mobileNumber", form.mobileNumber);
      payload.append("email", form.email.trim()); payload.append("profileImage", form.profileImage);
      await customerApi.post(`/customer/tickets/${ticketId}/transfer`, payload);
      setSuccess(true);
    } catch (error) { setServerError(error.response?.data?.message || "We couldn't transfer this ticket. Please try again."); submittedRef.current = false; }
    finally { setSubmitting(false); }
  };

  return <div className="publicSite customerAccount"><SiteHeader homeTheme />
    <main className="transferPage"><Link className="transferPage__back" to="/my-tickets">← Back to booked tickets</Link>
      <div className="transferPage__layout"><section className="transferPage__intro"><p className="transferPage__eyebrow">Ticket transfer</p><h1>Transfer your ticket</h1><p>Enter the new attendee’s details. Once confirmed, this ticket will no longer be available in your account.</p><div className="transferPage__ticket"><span>TRANSFERRING</span><strong>{ticket.ticketNumber || ticket.ticketTypeName || "Event ticket"}</strong><small>{ticket.eventName}</small></div></section>
        <form className="transferForm" onSubmit={submit} noValidate><h2>Recipient details</h2><p className="transferForm__required">Fields marked * are required.</p>{serverError && <p className="transferForm__serverError" role="alert">{serverError}</p>}
          <label className="transferForm__field">Full Name <b>*</b><input value={form.name} onChange={(event) => updateField("name", event.target.value)} onBlur={() => setErrors((current) => ({ ...current, name: validate(form).name }))} placeholder="Recipient’s full name" autoComplete="name" aria-invalid={Boolean(errors.name)} />{errors.name && <small role="alert">{errors.name}</small>}</label>
          <label className="transferForm__field">WhatsApp Number <b>*</b><span className="transferForm__phone"><span>+91</span><input value={form.mobileNumber} onChange={(event) => updateField("mobileNumber", event.target.value.replace(/\D/g, "").slice(0, 10))} onBlur={() => setErrors((current) => ({ ...current, mobileNumber: validate(form).mobileNumber }))} inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" aria-invalid={Boolean(errors.mobileNumber)} /></span><em>India country code is included.</em>{errors.mobileNumber && <small role="alert">{errors.mobileNumber}</small>}</label>
          <div className="transferForm__field">Face Picture <b>*</b><label className={`transferForm__photo ${errors.profileImage ? "transferForm__photo--error" : ""}`}><input id="transfer-photo-input" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={choosePhoto} />{previewUrl ? <img src={previewUrl} alt="Recipient preview" /> : <><span><FaUser /></span><strong><FaImage /> Upload face picture</strong><small>JPG, PNG, WEBP or HEIC · max 5 MB</small></>}</label>{previewUrl && <button className="transferForm__changePhoto" type="button" onClick={() => document.getElementById("transfer-photo-input")?.click()}>Change photo</button>}{errors.profileImage && <small role="alert">{errors.profileImage}</small>}</div>
          <label className="transferForm__field">Email Address <span>(optional)</span><input type="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} onBlur={() => setErrors((current) => ({ ...current, email: validate(form).email }))} placeholder="recipient@example.com" autoComplete="email" aria-invalid={Boolean(errors.email)} />{errors.email && <small role="alert">{errors.email}</small>}</label>
          <label className="transferForm__confirm"><input type="checkbox" checked={confirmed} onChange={(event) => { setConfirmed(event.target.checked); setServerError(""); }} /><span>I confirm that I want to transfer this ticket to the above-mentioned person.</span></label>
          <button className="transferForm__submit" type="submit" disabled={Object.keys(formErrors).length > 0 || !confirmed || submitting || success}>{submitting ? <><FaSpinner className="transferForm__spinner" /> Transferring ticket…</> : "Transfer Ticket"}</button>
        </form></div></main>
    {success && <div className="transferSuccess" role="dialog" aria-modal="true" aria-labelledby="transfer-success-title"><div className="transferSuccess__card"><div className="transferSuccess__icon"><FaCheck /></div><p className="transferSuccess__eyebrow">Transfer complete</p><h2 id="transfer-success-title">Transfer Successful!</h2><p>Your ticket has been successfully transferred.</p><div className="transferSuccess__recipient"><FaUser /><div><small>NEW TICKET HOLDER</small><strong>{form.name.trim()}</strong><span>+91 {form.mobileNumber}</span></div><b>Transferred</b></div><small className="transferSuccess__redirect">Returning to your booked tickets…</small></div></div>}</div>;
}
