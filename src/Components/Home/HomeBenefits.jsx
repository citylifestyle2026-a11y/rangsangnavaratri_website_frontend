import {
  ConfirmationNumberOutlined,
  CreditCardOutlined,
  SupportAgentOutlined,
  VerifiedOutlined,
} from "@mui/icons-material";

const benefits = [
  {
    Icon: CreditCardOutlined,
    title: "Easy Booking",
    description: "Choose a pass and complete your Navratri booking online.",
  },
  {
    Icon: ConfirmationNumberOutlined,
    title: "Booking Updates",
    description: "Find your booking details and ticket updates in your account.",
  },
  {
    Icon: VerifiedOutlined,
    title: "Official Event Passes",
    description: "Explore passes for the Shubh Avsar Navratri celebration.",
  },
  {
    Icon: SupportAgentOutlined,
    title: "Ticket Assistance",
    description: "Get help with your booking and ticket questions.",
  },
];

export default function HomeBenefits() {
  return (
    <section className="homeBenefits" aria-labelledby="home-benefits-title">
      <div className="homeBenefits__inner">
        <div className="homeBenefits__heading">
          <p className="homeBenefits__eyebrow">Shubh Avsar</p>
          <h2 id="home-benefits-title">Your Trusted Ticket Partner</h2>
          <p>Everything you need to enjoy your Navratri celebration.</p>
        </div>
        <div className="homeBenefits__grid">
          {benefits.map(({ Icon, title, description }) => (
            <article className="homeBenefits__card" key={title}>
              <span className="homeBenefits__icon">
                <Icon aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
