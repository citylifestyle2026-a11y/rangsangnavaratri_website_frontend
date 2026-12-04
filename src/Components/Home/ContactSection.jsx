import { FaWhatsapp } from "react-icons/fa";
import { HiOutlineArrowRight, HiOutlineChatAlt, HiOutlineLocationMarker, HiOutlineMail, HiOutlinePhone, HiOutlineUser } from "react-icons/hi";
import { MOBILE_ERROR_MESSAGE, normalizeMobileNumber } from "../../utilits/mobileNumber";
import "../../assets/CSS/HomeContact.css";

// Set the official business recipient, including country code, in the Vite environment.
const WHATSAPP_NUMBER = (import.meta.env.VITE_BUSINESS_WHATSAPP_NUMBER || "").trim().replace(/^\+/, "");
const hasRecipient = /^[1-9]\d{6,14}$/.test(WHATSAPP_NUMBER);
const contacts = [
  ["Phone", "+91 89800 09014", "tel:+918980009014", HiOutlinePhone],
  ["Phone 2", "+91 89800 09015", "tel:+918980009015", HiOutlinePhone],
  ["Email", "subhavsar@gmail.com", "mailto:subhavsar@gmail.com", HiOutlineMail],
  ["Venue", "Seasons Hotel, surat", "https://www.google.com/maps/search/?api=1&query=Seasons+Hotel%2C+Rajkot", HiOutlineLocationMarker],
];

function sendEnquiry(event) {
  event.preventDefault();
  const { fullName, mobile, enquiry } = event.currentTarget.elements;
  const phone = normalizeMobileNumber(mobile.value);
  fullName.setCustomValidity(fullName.value.trim() ? "" : "Enter your full name.");
  mobile.setCustomValidity(phone ? "" : MOBILE_ERROR_MESSAGE);
  enquiry.setCustomValidity(enquiry.value.trim() ? "" : "Enter your enquiry.");
  if (!event.currentTarget.reportValidity() || !hasRecipient) return;
  const message = `Navratri enquiry\nName: ${fullName.value.trim()}\nMobile: +${phone}\n\n${enquiry.value.trim()}`;
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

export default function ContactSection() {
  return <section id="contact" className="eventContact" aria-labelledby="event-contact-title">
    <header className="eventContact__header">
      <span>❖ CONTACT ❖</span>
      <h2 id="event-contact-title">We're Here to Help</h2>
      <span aria-hidden="true">⋄ ❀ ⋄</span>
      <p>Reach out for passes, venue details, group bookings, or any event support.</p>
    </header>
    <div className="eventContact__grid">
      <article className="eventContact__card">
        <h3>Get in Touch <HiOutlinePhone aria-hidden="true" /></h3>
        <p>Our team responds quickly during the Navratri season. Reach us directly for the fastest reply.</p>
        <address>{contacts.map(([label, value, href, Icon]) =>
          <a key={label} href={href} target={label === "Venue" ? "_blank" : undefined} rel={label === "Venue" ? "noopener noreferrer" : undefined}>
            <i><Icon aria-hidden="true" /></i><span><small>{label}</small>{value}</span>
          </a>
        )}</address>
      </article>
      <article className="eventContact__card">
        <h3>Send an Enquiry</h3>
        <p>Share your details and we'll connect with you on WhatsApp.</p>
        <form onSubmit={sendEnquiry} onInput={event => event.target.setCustomValidity("")}>
          <label><HiOutlineUser /><input required name="fullName" autoComplete="name" aria-label="Full Name" placeholder="Full Name" /></label>
          <label><HiOutlinePhone /><b>+91</b><input required name="mobile" type="tel" autoComplete="tel-national" aria-label="Mobile Number" placeholder="Mobile Number" /></label>
          <label><HiOutlineChatAlt /><textarea required name="enquiry" rows="3" aria-label="How can we help you?" placeholder="How can we help you?" /></label>
          <button disabled={!hasRecipient} type="submit"><FaWhatsapp /> Continue on WhatsApp <HiOutlineArrowRight /></button>
          {!hasRecipient && <small>For now, please call or email our team for enquiries.</small>}
        </form>
      </article>
    </div>
  </section>;
}
