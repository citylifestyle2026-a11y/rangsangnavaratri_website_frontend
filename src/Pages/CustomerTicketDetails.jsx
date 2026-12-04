import { Link, useLocation } from "react-router-dom";
import { publicEvents, festivalPasses } from "../data/publicEvents";
import SiteHeader from "../Components/Home/SiteHeader";

export default function CustomerTicketDetails() {
  const { state } = useLocation();
  const event = state?.eventId
    ? publicEvents.find(item => item.slug === state.eventId)
    : publicEvents.find(item => item.passes === festivalPasses);
  const pass = event?.passes.find(item => item.id === state?.ticket?.id);
  return <div className="publicSite homePage"><SiteHeader homeTheme />
    <main className="festivalListing"><div className="festivalBooking">
      {pass ? <>
        <small>{event.category}</small><h1>{event.title}</h1>
        <h2>{pass.name} · ₹{pass.price}</h2>
        <p>{event.date} · {event.time}</p><p>{event.venue}</p>
        <Link className="festivalAction" to="/home#contact">Contact the booking team</Link>
      </> : <><h1>Select an event pass</h1><Link to="/home#tickets">Browse passes</Link></>}
    </div></main></div>;
}
