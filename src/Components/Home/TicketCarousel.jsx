import { useCallback, useEffect, useRef, useState } from "react";
import { HiCheck, HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { useNavigate } from "react-router-dom";
import { formatINR } from "../../utilits/currency";

import { ticketFeatures, usePublicTickets } from "../../data/publicEvents";

export default function TicketCarousel() {
  const { data, loading, error, retry } = usePublicTickets("/public/tickets");
  const tickets = data?.tickets || [];
  const count = tickets.length;
  const [index, setActive] = useState(0);
  const active = Math.min(index, Math.max(0, count - 1));
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(() => document.hidden);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStart = useRef(null);
  const navigate = useNavigate();

  const move = useCallback((step) => {
    if (count > 1) setActive((current) => (Math.min(current, count - 1) + step + count) % count);
  }, [count]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(media.matches);
    updateMotion();
    media.addEventListener("change", updateMotion);
    return () => media.removeEventListener("change", updateMotion);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (count < 2 || paused || tabHidden || reducedMotion) return undefined;
    const timer = window.setTimeout(() => move(1), 3800);
    return () => window.clearTimeout(timer);
  }, [active, count, move, paused, reducedMotion, tabHidden]);

  const onSwipeEnd = (event) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 45) move(distance < 0 ? 1 : -1);
    touchStart.current = null;
  };

  const openTicketDetails = (ticket) => {
    if (ticket.availableCount > 0) navigate(`/tickets/${ticket.eventId}/${ticket._id}`);
  };

  return <section className="ticketSection ticketShowcase" id="tickets" aria-labelledby="ticket-title">
    <div aria-hidden="true" className="memoryGallery__rings" />
    <div aria-hidden="true" className="memoryGallery__lights" />
    <div className="ticketHeading"><p className="ticketEyebrow">Navratri 2026</p><h1 id="ticket-title">Choose <em>Your Pass</em></h1><p>Pick the pass that makes your celebration feel just right.</p></div>
    <div className="ticketCarousel" role="region" aria-roledescription="carousel" aria-label="Navratri ticket passes" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
      {count > 1 && <button type="button" className="ticketArrow ticketArrowLeft" onClick={() => move(-1)} aria-label="Show previous pass"><HiChevronLeft /></button>}
      <div className="carousel-viewport" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={onSwipeEnd}>
        <div className="passDeck">
          {!count && <div className="ticketHeading" role="status"><p>{loading ? "Loading passes..." : error || "No passes are available right now."}</p>
            {error && <button className="ticketBookButton" type="button" onClick={retry}>Retry</button>}</div>}
          {tickets.map((ticket, index) => {
            const offset = (index - active + count) % count;
            const selected = index === active;
            return <article
            className="ticketSlide passCard"
            data-position={count === 2 && !selected ? 2 : count > 2 && offset === count - 1 ? -1 : offset}
            key={ticket._id}
            aria-roledescription="slide"
            aria-label={ticket.ticketName}
            aria-hidden={!selected}
            role="group"
            tabIndex={!selected ? -1 : 0}
            onClick={() => selected ? openTicketDetails(ticket) : setActive(index)}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openTicketDetails(ticket);
              }
            }}
          >
            <div className="ticketIdentity"><h2>{ticket.ticketName}</h2><p className="ticketDescription">{ticket.description}</p></div>
            <ul className="ticketFeatures">{ticketFeatures(ticket).map((feature) => <li key={feature}><HiCheck />{feature}</li>)}</ul>
            <div className="ticketPurchase"><p className="ticketPrice">{formatINR(ticket.amount)}<span> / person</span></p><button type="button" className="ticketBookButton" disabled={!ticket.availableCount} onClick={(event) => { event.stopPropagation(); openTicketDetails(ticket); }} tabIndex={!selected ? -1 : undefined}>{ticket.availableCount ? "Book Now" : "Sold Out"}</button></div>
          </article>;
          })}
        </div>
      </div>
      {count > 1 && <button type="button" className="ticketArrow ticketArrowRight" onClick={() => move(1)} aria-label="Show next pass"><HiChevronRight /></button>}
    </div>
    {count > 1 && <div className="ticketDots" aria-label="Pass pagination">{tickets.map((ticket, index) => <button type="button" key={ticket._id} className={index === active ? "ticketDot ticketDotActive" : "ticketDot"} onClick={() => setActive(index)} aria-label={`Show ${ticket.ticketName} pass`} aria-current={index === active ? "true" : undefined} />)}</div>}
  </section>;
}
