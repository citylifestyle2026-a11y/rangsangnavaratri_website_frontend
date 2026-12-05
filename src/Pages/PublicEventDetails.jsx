import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Bookmark, BookmarkBorder, CalendarMonthOutlined, Schedule, PlaceOutlined, ShareOutlined, ArrowForward } from "@mui/icons-material";
import SiteHeader from "../Components/Home/SiteHeader";
import SiteFooter from "../Components/Home/SiteFooter";
import DOMPurify from "dompurify";
import poster from "../assets/images/pass.jpeg";
import { eventSchedule, ticketFeatures, ticketPath, usePublicTickets } from "../data/publicEvents";
import "../assets/CSS/PublicEvents.css";

function EventCard({ event, pass }) {
  const schedule = eventSchedule(event);
  const path = `/tickets/${event._id}/${pass._id}`;
  const storageKey = "saved-event:" + event._id;
  const [saved, setSaved] = useState(() => {
    try { return localStorage.getItem(storageKey) === "1"; } catch { return false; }
  });
  const [notice, setNotice] = useState("");
  const [imageFallback, setImageFallback] = useState(0);
  const ticketImage = pass.image;
  const eventImage = event.image;
  useEffect(() => setImageFallback(0), [pass._id, ticketImage, eventImage]);
  const imageSources = [ticketImage, eventImage, poster].filter(Boolean);

  async function share() {
    const url = new URL(path, window.location.origin).href;
    if (navigator.share) {
      try { await navigator.share({ title: event.title, url }); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); setNotice("Event link copied."); }
    catch { setNotice(url); }
  }

  function bookmark() {
    try {
      if (saved) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, "1");
      setSaved(!saved);
    } catch { setNotice("Your browser could not save this event."); }
  }

  return <article className="festivalCard">
    <div className="festivalPoster">
      <img src={imageSources[Math.min(imageFallback, imageSources.length - 1)]} alt={pass.ticketName + " ticket image"} onError={() => setImageFallback(index => Math.min(index + 1, imageSources.length - 1))} />
    </div>
    <div className="festivalTools">
      <button type="button" aria-label="Share event" onClick={share}><ShareOutlined /></button>
      <button type="button" aria-label="Save event" aria-pressed={saved} onClick={bookmark}>{saved ? <Bookmark /> : <BookmarkBorder />}</button>
    </div>
    <div className="festivalSummary">
      <small>{event.edition}</small>
      <h1>{event.title}</h1>
      <p><CalendarMonthOutlined />{schedule.date}</p>
      <p><Schedule />{schedule.time}</p>
      <p><PlaceOutlined />{schedule.venue}</p>
      {event.artist && <p>{event.artist}</p>}
    </div>
    <aside className="festivalPrice">
      <h2>{pass.ticketName}</h2>
      <strong>₹{pass.amount.toLocaleString("en-IN")}</strong>
      <p>{pass.description}</p>
        <ul>{ticketFeatures(pass).map(feature => <li key={feature}>{feature}</li>)}</ul>
        {pass.availableCount ? <Link className="festivalAction" to={`/booking/${event._id}/${pass._id}`}>Book Now <ArrowForward /></Link> : <span className="festivalAction">Sold Out</span>}
    </aside>
    {notice && <output className="festivalNotice">{notice}</output>}
    <div className="festivalAbout"><h2>About This Event</h2><div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(event.description) }} /></div>
  </article>;
}

export default function PublicEventDetails() {
  const { eventId, passId } = useParams();
  const { data, loading, error, retry } = usePublicTickets(ticketPath(eventId, passId));
  const pass = data?.ticket;
  useEffect(() => { window.scrollTo(0, 0); }, [eventId, passId]);
  if (!passId) return <Navigate replace to="/home#tickets" />;
  return <div className="publicSite homePage"><SiteHeader homeTheme />
    <main className="festivalListing">{pass ? <EventCard key={passId} event={pass.event} pass={pass} /> : loading ? <p role="status">Loading pass...</p> :
      <div><h1>{error || "Pass not found"}</h1><button type="button" onClick={retry}>Retry</button> <Link to="/home#tickets">Choose a pass</Link></div>}</main>
    <SiteFooter homeTheme /></div>;
}
