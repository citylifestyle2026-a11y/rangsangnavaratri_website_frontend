import { useCallback, useEffect, useRef, useState } from "react";
import { HiCheck, HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { useNavigate } from "react-router-dom";
import { formatINR } from "../../utilits/currency";

import { navratriEvent } from "../../data/publicEvents";

const TICKETS = navratriEvent.passes;

export default function TicketCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(() => document.hidden);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStart = useRef(null);
  const navigate = useNavigate();

  const move = useCallback((step) => {
    setActive((index) => (index + step + TICKETS.length) % TICKETS.length);
  }, []);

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
    if (paused || tabHidden || reducedMotion) return undefined;
    const timer = window.setTimeout(() => move(1), 3800);
    return () => window.clearTimeout(timer);
  }, [active, move, paused, reducedMotion, tabHidden]);

  const onSwipeEnd = (event) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 45) move(distance < 0 ? 1 : -1);
    touchStart.current = null;
  };

  const openTicketDetails = (ticket) => {
    navigate(`/tickets/${navratriEvent.slug}/${ticket.id}`);
  };

  return <section className="ticketSection ticketShowcase" id="tickets" aria-labelledby="ticket-title">
    <div aria-hidden="true" className="memoryGallery__rings" />
    <div aria-hidden="true" className="memoryGallery__lights" />
    <div className="ticketHeading"><p className="ticketEyebrow">Navratri 2026</p><h1 id="ticket-title">Choose <em>Your Pass</em></h1><p>Pick the pass that makes your celebration feel just right.</p></div>
    <div className="ticketCarousel" role="region" aria-roledescription="carousel" aria-label="Navratri ticket passes" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
      <button type="button" className="ticketArrow ticketArrowLeft" onClick={() => move(-1)} aria-label="Show previous pass"><HiChevronLeft /></button>
      <div className="carousel-viewport" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={onSwipeEnd}>
        <div className="passDeck">
          {TICKETS.map((ticket, index) => {
            const offset = (index - active + TICKETS.length) % TICKETS.length;
            const selected = index === active;
            return <article
            className="ticketSlide passCard"
            data-position={offset === TICKETS.length - 1 ? -1 : offset}
            key={ticket.id}
            aria-roledescription="slide"
            aria-label={ticket.name}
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
            <div className="ticketIdentity">{ticket.id === "vip" && <span className="ticketPopular">Most festive</span>}<h2>{ticket.name}</h2><p className="ticketDescription">{ticket.description}</p></div>
            <ul className="ticketFeatures">{(ticket.features || []).map((feature) => <li key={feature}><HiCheck />{feature}</li>)}</ul>
            <div className="ticketPurchase"><p className="ticketPrice">{formatINR(ticket.price)}<span> / person</span></p><button type="button" className="ticketBookButton" onClick={(event) => { event.stopPropagation(); openTicketDetails(ticket); }} tabIndex={!selected ? -1 : undefined}>Book Now</button></div>
          </article>;
          })}
        </div>
      </div>
      <button type="button" className="ticketArrow ticketArrowRight" onClick={() => move(1)} aria-label="Show next pass"><HiChevronRight /></button>
    </div>
    <div className="ticketDots" aria-label="Pass pagination">{TICKETS.map((ticket, index) => <button type="button" key={ticket.id} className={index === active ? "ticketDot ticketDotActive" : "ticketDot"} onClick={() => setActive(index)} aria-label={`Show ${ticket.name} pass`} aria-current={index === active ? "true" : undefined} />)}</div>
  </section>;
}
