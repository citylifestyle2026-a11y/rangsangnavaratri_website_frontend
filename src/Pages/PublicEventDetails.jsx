import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Bookmark, BookmarkBorder, CalendarMonthOutlined, Schedule, PlaceOutlined, ShareOutlined, ArrowForward } from "@mui/icons-material";
import SiteHeader from "../Components/Home/SiteHeader";
import SiteFooter from "../Components/Home/SiteFooter";
import { publicEvents } from "../data/publicEvents";
import "../assets/CSS/PublicEvents.css";

function EventCard({ event, pass }) {
  const path = `/tickets/${event.slug}/${pass.id}`;
  const storageKey = "saved-event:" + event.slug;
  const [saved, setSaved] = useState(() => {
    try { return localStorage.getItem(storageKey) === "1"; } catch { return false; }
  });
  const [notice, setNotice] = useState("");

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
      <img src={event.poster} alt={event.title + " event poster"} />
    </div>
    <div className="festivalTools">
      <button type="button" aria-label="Share event" onClick={share}><ShareOutlined /></button>
      <button type="button" aria-label="Save event" aria-pressed={saved} onClick={bookmark}>{saved ? <Bookmark /> : <BookmarkBorder />}</button>
    </div>
    <div className="festivalSummary">
      <small>{event.category}</small>
      <h1>{event.title}</h1>
      <p><CalendarMonthOutlined />{event.date}</p>
      <p><Schedule />{event.time}</p>
      <p><PlaceOutlined />{event.venue}</p>
      {event.artist && <p>{event.artist}</p>}
    </div>
    <aside className="festivalPrice">
      <h2>{pass.name}</h2>
      <strong>₹{pass.price.toLocaleString("en-IN")}</strong>
      <p>{pass.description}</p>
        <ul>{pass.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
        <Link className="festivalAction" to={`/booking/${event.slug}/${pass.id}`}>Book Now <ArrowForward /></Link>
        {import.meta.env.DEV && <p><Link to={`/test-booking/${event.slug}/${pass.id}`}>Test booking</Link></p>}
    </aside>
    {notice && <output className="festivalNotice">{notice}</output>}
    <div className="festivalAbout"><h2>About This Event</h2><p>{event.description}</p></div>
  </article>;
}

export default function PublicEventDetails() {
  const { eventId, passId } = useParams();
  const event = publicEvents.find(item => item.slug === eventId);
  const pass = event?.passes.find(item => item.id === passId);
  useEffect(() => { window.scrollTo(0, 0); }, [eventId, passId]);
  if (event && !passId) return <Navigate replace to="/home#tickets" />;
  return <div className="publicSite homePage"><SiteHeader homeTheme />
    <main className="festivalListing">{pass ? <EventCard key={passId} event={event} pass={pass} /> :
      <div><h1>Pass not found</h1><Link to="/home#tickets">Choose a pass</Link></div>}</main>
    <SiteFooter homeTheme /></div>;
}
