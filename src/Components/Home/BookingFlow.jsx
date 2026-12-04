import {
  AccountBalanceWalletOutlined,
  AppRegistrationOutlined,
  CalendarMonthOutlined,
  ConfirmationNumberOutlined,
  QrCode2Outlined,
} from "@mui/icons-material";
import "../../assets/CSS/BookingFlow.css";

const steps = [
  {
    Icon: CalendarMonthOutlined,
    title: "Book Now",
    description: "Click Book Now to start your booking.",
  },
  {
    Icon: ConfirmationNumberOutlined,
    title: "Select Pass Type",
    description: "Choose your pass type to start booking.",
  },
  {
    Icon: AppRegistrationOutlined,
    title: "Fill Registration",
    description: "Enter details and upload pass photo + Aadhaar.",
  },
  {
    Icon: AccountBalanceWalletOutlined,
    title: "Complete Payment",
    description: "Pay securely via UPI, card, or wallet.",
  },
  {
    Icon: QrCode2Outlined,
    title: "Receive QR Pass",
    description: "Get your QR pass on WhatsApp, email & download.",
  },
];

export default function BookingFlow() {
  return (
    <section className="bookingFlow" aria-labelledby="booking-flow-title">
      <div className="bookingFlow__inner">
        <header className="bookingFlow__heading">
          <p className="bookingFlow__eyebrow">Booking Flow</p>
          <h2 id="booking-flow-title">
            <span>Ticket Booking &amp; QR Pass</span>
            <span>Workflow</span>
          </h2>
          <span className="bookingFlow__divider" aria-hidden="true" />
          <p className="bookingFlow__intro">
            Follow these simple steps to book your pass and receive your QR entry
            pass instantly.
          </p>
        </header>

        <ol className="bookingFlow__steps">
          {steps.map(({ Icon, title, description }, index) => (
            <li className="bookingFlow__step" key={title}>
              <span className="bookingFlow__stepNumber">
                {String(index + 1).padStart(2, "0")}
              </span>
              <Icon className="bookingFlow__icon" aria-hidden="true" />
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>

        <a className="bookingFlow__cta" href="#tickets">
          Book Now <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  );
}
