import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { CheckRounded, SupportAgent } from "@mui/icons-material";
import customerApi from "../api/customerApi";
import SiteHeader from "../Components/Home/SiteHeader";
import publicApi from "../api/publicApi";
import { ticketPath } from "../data/publicEvents";
import { helpline } from "../data/helpline";
import "../assets/CSS/ReservePass.css";

const steps = ["Pass & Quantity", "Your Details", "Confirmation"];
const money = value => "₹" + value.toLocaleString("en-IN");
const businessWhatsApp = (import.meta.env.VITE_BUSINESS_WHATSAPP_NUMBER || "").replace(/^\+/, "");

function loadDraft(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) || {}; } catch { return {}; }
}

function Reservation({ eventId, passId, draftKey, testMode }) {
  const [draft, setDraft] = useState(() => {
    const cached = loadDraft(draftKey);
    return { quantity: 1, customerName: "", whatsappNumber: "", ...cached,
      step: cached.step === 2 ? 2 : 1, requestKey: cached.requestKey || crypto.randomUUID() };
  });
  const [offer, setOffer] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const url = `/customer/booking-requests/${encodeURIComponent(eventId)}/${encodeURIComponent(passId)}`;
  const step = receipt ? 3 : draft.step;
  const update = changes => setDraft(prev => ({ ...prev, ...changes }));

  useEffect(() => {
    if (receipt) return;
    try { sessionStorage.setItem(draftKey, JSON.stringify(draft)); } catch { /* Storage is optional. */ }
  }, [draftKey, draft, receipt]);

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    const request = testMode
      ? publicApi.get(ticketPath(eventId, passId), config).then(({ data: { ticket } }) => ({
          eventName: ticket.event.title, passName: ticket.ticketName, description: ticket.description,
          pricePerPass: ticket.amount, maxQuantity: Math.min(10, ticket.availableCount),
        }))
      : customerApi.get(url, config).then(({ data }) => data);
    request.then(data => {
      if (!Number.isFinite(data.pricePerPass) || !Number.isInteger(data.maxQuantity)) throw Error();
      setOffer(data);
      setDraft(prev => {
        if (prev.quantity >= 1 && prev.quantity <= data.maxQuantity && Number.isInteger(prev.quantity)) return prev;
        return { ...prev, quantity: Math.max(1, data.maxQuantity), step: 1 };
      });
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.response?.data?.message || "Could not load pass availability.");
    });
    return () => controller.abort();
  }, [url, attempt, testMode, eventId, passId]);

  async function submit(e) {
    e.preventDefault();
    if (locked.current || !offer || draft.quantity > offer.maxQuantity) return;
    const name = draft.customerName.trim();
    if (name.length < 2 || !/^\p{L}[\p{L}\p{M} .’'-]*$/u.test(name)) {
      setError("Enter your full name using letters."); return;
    }
    if (!/^[6-9]\d{9}$/.test(draft.whatsappNumber)) {
      setError("Enter a 10-digit Indian WhatsApp number after +91."); return;
    }
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      if (testMode) {
        setReceipt({ ...offer, bookingReference: "TEST-" + draft.requestKey, customerName: name,
          whatsappNumber: "91" + draft.whatsappNumber, quantity: draft.quantity,
          totalAmount: offer.pricePerPass * draft.quantity });
        try { sessionStorage.removeItem(draftKey); } catch { /* Storage is optional. */ }
        return;
      }
      const { data } = await customerApi.post(url, {
        requestKey: draft.requestKey, customerName: name, whatsappNumber: draft.whatsappNumber,
        quantity: draft.quantity, quotedPrice: offer.pricePerPass,
      });
      if (!data.bookingReference || !["Requested", "Pending"].includes(data.bookingStatus)) throw Error();
      setReceipt({ ...data, bookingStatus: "Pending" });
      try { sessionStorage.removeItem(draftKey); } catch { /* Storage is optional. */ }
    } catch (err) {
      if ([404, 409].includes(err.response?.status)) {
        update({ step: 1 });
        setOffer(null);
        setAttempt(n => n + 1);
      }
      setError(err.response?.data?.message || "Could not verify your booking. Please retry.");
    } finally { locked.current = false; setBusy(false); }
  }

  const summary = receipt || (offer && { ...offer, quantity: draft.quantity, totalAmount: offer.pricePerPass * draft.quantity });
  return <main className="reservePass">
    <header><h1>Reserve Your Spot</h1><p>{testMode ? "Test booking · Use sample details. No tickets or messages will be sent." : "Complete these simple steps to secure your Navratri pass."}</p></header>
    <ol className="reserveSteps">{steps.map((title, i) => <li key={title} aria-current={step === i + 1 ? "step" : undefined}>
      <span>{step > i + 1 ? <CheckRounded /> : "0" + (i + 1)}</span>{title}
    </li>)}</ol>
    <section className="reserveCard" aria-label={steps[step - 1]}>
      {error && <p role="alert">{error}</p>}
      {!offer && !receipt && (error ? <button onClick={() => { setError(""); setAttempt(n => n + 1); }}>Retry availability</button> : <p role="status">Checking price and availability…</p>)}
      {step === 1 && offer && <>
        <h2>Choose Your Pass</h2><p>Select the number of passes you want to book.</p>
        <h3>{offer.eventName} · {offer.passName}</h3><p>{offer.description}</p>
        <p>{money(offer.pricePerPass)} per pass · {offer.maxQuantity ? `Up to ${offer.maxQuantity} per booking` : "Sold out"}</p>
        <div className="reserveQty"><button aria-label="Decrease quantity" disabled={draft.quantity <= 1} onClick={() => update({ quantity: draft.quantity - 1 })}>−</button>
          <strong>Quantity · {draft.quantity}</strong>
          <button aria-label="Increase quantity" disabled={draft.quantity >= offer.maxQuantity} onClick={() => update({ quantity: draft.quantity + 1 })}>+</button></div>
      </>}
      {step === 2 && offer && <><h2>Your Details</h2><p>Enter your information to receive your Navratri passes on WhatsApp.</p></>}
      {step === 3 && <><h2>{testMode ? "Test booking complete" : "Your Booking Request is Received!"}</h2><p>{testMode ? "Your sample booking summary is ready." : "Thank you for booking with SHUBH SAVSAR."}</p>
        <dl><dt>Booking reference</dt><dd>{receipt.bookingReference}</dd><dt>Customer name</dt><dd>{receipt.customerName}</dd><dt>WhatsApp number</dt><dd>+{receipt.whatsappNumber}</dd></dl></>}
      {summary && <div className="reserveTotal" aria-live="polite">
        <span>{step === 1 ? "Total amount" : `${summary.eventName} · ${summary.passName} × ${summary.quantity}`}</span>
        <strong>{money(summary.totalAmount)}</strong>
      </div>}
      {step === 1 && offer && <button className="reservePrimary" disabled={!offer.maxQuantity} onClick={() => update({ step: 2 })}>Next →</button>}
      {step === 2 && offer && <form onSubmit={submit}>
        <label>Full Name<input required maxLength={100} autoComplete="name" placeholder="Enter your full name" value={draft.customerName} onChange={e => update({ customerName: e.target.value })} /></label>
        <label>WhatsApp Number<span className="reserveMobile">+91<input required type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="Enter your WhatsApp number" value={draft.whatsappNumber} onChange={e => update({ whatsappNumber: e.target.value })} /></span></label>
        <div className="reserveActions"><button type="button" disabled={busy} onClick={() => { setError(""); update({ step: 1 }); }}>← Back</button>
          <button className="reservePrimary" disabled={busy}>{busy ? "Recording your request…" : "Finish Your Booking →"}</button></div>
      </form>}
      {receipt && testMode && <Link to="/home#tickets">Test another pass</Link>}
      {receipt && <><aside><SupportAgent aria-hidden="true" /><h3>Our team will contact you.</h3></aside>
        <h3>Need Help?</h3><p>For booking-related questions, contact our support team.</p>
        <a href={helpline.href}>24/7 Helpline · {helpline.number}</a>
        {!testMode && /^[1-9]\d{6,14}$/.test(businessWhatsApp) && <p><a href={`https://wa.me/${businessWhatsApp}`}>Contact support on WhatsApp</a></p>}</>}
    </section>
  </main>;
}

export default function ReservePass({ testMode = false }) {
  const { eventId, passId } = useParams();
  const customer = useSelector(state => state.customerAuth.profile);
  const key = [testMode ? "test-reservation" : "reservation", customer?._id || customer?.id || customer?.mobile || "session", eventId, passId].join(":");
  return <div className="publicSite homePage"><SiteHeader homeTheme />
    <Reservation key={key} draftKey={key} eventId={eventId} passId={passId} testMode={testMode} />
  </div>;
}
