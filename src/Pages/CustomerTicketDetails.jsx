import { Link, useLocation } from "react-router-dom";
import { eventSchedule, ticketPath, usePublicTickets } from "../data/publicEvents";
import SiteHeader from "../Components/Home/SiteHeader";

export default function CustomerTicketDetails() {
  const { state } = useLocation();
  const { data, loading, error, retry } = usePublicTickets(ticketPath(state?.eventId, state?.ticket?._id || state?.ticket?.id));
  const pass = data?.ticket;
  const event = pass?.event;
  const schedule = event && eventSchedule(event);
  return <div className="publicSite homePage"><SiteHeader homeTheme />
    <main className="festivalListing"><div className="festivalBooking">
      {pass ? <>
        <small>{event.edition}</small><h1>{event.title}</h1>
        <h2>{pass.ticketName} · ₹{pass.amount}</h2>
        <p>{schedule.date} · {schedule.time}</p><p>{schedule.venue}</p>
        <Link className="festivalAction" to="/home#contact">Contact the booking team</Link>
      </> : loading ? <p role="status">Loading pass...</p> : <><h1>{error || "Select an event pass"}</h1>{error && <button onClick={retry}>Retry</button>}<Link to="/home#tickets">Browse passes</Link></>}
    </div></main></div>;
}
