import { useEffect } from "react";
import { Link } from "react-router-dom";
import SiteHeader from "../Components/Home/SiteHeader";

const privacyPoints = [
  ["Personal Information", "We collect participants' names, photos, and phone numbers during the booking process for identification and event management purposes."],
  ["Data Privacy", "Participants' personal information will be kept confidential and will not be sold or shared with unauthorized third parties."],
  ["Identity Verification", "Participants' details and photographs may be used for identity verification at the event entrance."],
  ["Payment Security", "Our website does not accept direct online payments. Payment instructions are provided by our authorized event management team, and we do not store customers' banking or card details."],
  ["Photography & Videography", "Photographs and videos captured during the event may be used for promotional activities, subject to applicable privacy requirements."],
  ["Communication", "Registered phone numbers may be used to share booking confirmations, event updates, and important announcements."],
  ["Data Security", "We take reasonable security measures to protect participants' personal information from unauthorized access or misuse."],
  ["Data Retention", "Personal information will be retained only for as long as necessary for event management and applicable legal requirements."],
  ["Privacy Rights", "Participants may contact the event organizer to request access, correction, or deletion of their personal information, subject to applicable requirements."],
  ["Policy Updates", "The event organizer reserves the right to update this Privacy Policy as necessary."],
];

const refundPoints = [
  ["Booking Process", "Customers can book Navratri event passes directly through our official website."],
  ["Payment Method", "Our website does not accept direct online payments. Once a booking is placed, our official team will contact the customer via WhatsApp or phone call to provide payment instructions."],
  ["Secure Payments", "Customers are advised to make payments only through payment details provided by our authorized event management team."],
  ["Booking Confirmation", "Your booking will be officially confirmed after successful payment verification by our team."],
  ["Refund Request", "Customers can request a refund by contacting our official support team through WhatsApp or phone call, subject to the applicable cancellation policy."],
  ["Refund Processing Time", "Eligible and approved refunds will be processed within 2–3 business days of refund approval."],
  ["Refund Method", "Refunds will be issued through the original payment method or another verified payment method agreed upon with the customer."],
  ["Event Cancellation", "If the event is cancelled by the organizer, eligible customers will receive a refund in accordance with our refund policy."],
  ["Customer Privacy & Safety", "We prioritize customer privacy and payment security. Our team will never ask for your OTP, UPI PIN, or banking passwords."],
  ["Transparency & Trust", "We are committed to providing a transparent, reliable, and secure booking experience for all our customers."],
  ["Customer Support", "For any booking, payment, cancellation, or refund-related queries, customers can contact our official support team."],
];

export default function PolicyPage({ title, topic }) {
  useEffect(() => { window.scrollTo(0, 0); }, [title]);
  return (
    <div className="publicSite homePage">
      <SiteHeader homeTheme />
      <main className="sitePolicyContent">
        <h1>{title}</h1>
        {title === "Privacy Policy" || title === "Refund Policy" ? (
          <>
            <p className="sitePolicyIntro">{title === "Privacy Policy" ? "Please review how we handle and protect your personal information." : "Please review the payment and refund information for your booking."}</p>
            <ol className="sitePolicyCards">
              {(title === "Privacy Policy" ? privacyPoints : refundPoints).map(([heading, description], index) => (
                <li key={heading}>
                  <span className="sitePolicyCards__number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <div><h2>{heading}</h2><p>{description}</p></div>
                </li>
              ))}
            </ol>
          </>
        ) : <p>For information about {topic}, please contact the event team.</p>}
        <Link className="sitePolicyContact" to="/home#contact">Contact Us</Link>
      </main>
    </div>
  );
}
