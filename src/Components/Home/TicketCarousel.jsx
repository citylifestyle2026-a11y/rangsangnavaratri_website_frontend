import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HiCheck, HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { useNavigate } from "react-router-dom";
import { formatINR } from "../../utilits/currency";

const TRANSITION_MS = 500;
const TICKETS = [
  { id: "basic", name: "Basic", price: 100, description: "A joyful evening of dandiya.", features: ["Event entry", "Dandiya access", "Festival vibes"] },
  { id: "standard", name: "Standard", price: 200, description: "Extra comfort for the celebration.", features: ["Everything in Basic", "Priority entry", "Welcome refreshment"] },
  { id: "premium", name: "Premium", price: 300, description: "A fuller festive experience.", features: ["Everything in Standard", "Reserved zone", "Snack coupon"] },
  { id: "vip", name: "VIP", price: 400, description: "Our most memorable Navratri night.", features: ["Everything in Premium", "VIP seating", "Dedicated assistance"] },
];

export default function TicketCarousel() {
  const tickets = useMemo(() => [...TICKETS].sort((a, b) => a.price - b.price), []);
  const slides = useMemo(() => [
    { ...tickets.at(-1), clone: true },
    ...tickets.map((ticket) => ({ ...ticket, clone: false })),
    { ...tickets[0], clone: true },
  ], [tickets]);
  const [position, setPosition] = useState(1);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(() => document.hidden);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [autoplayVersion, setAutoplayVersion] = useState(0);
  const positionRef = useRef(1);
  const lockedRef = useRef(false);
  const fallbackTimerRef = useRef(null);
  const rafOneRef = useRef(null);
  const rafTwoRef = useRef(null);
  const touchStart = useRef(null);
  const navigate = useNavigate();

  const setCarouselPosition = useCallback((nextPosition) => {
    positionRef.current = nextPosition;
    setPosition(nextPosition);
  }, []);

  const clearMoveTimers = useCallback(() => {
    window.clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = null;
    window.cancelAnimationFrame(rafOneRef.current);
    window.cancelAnimationFrame(rafTwoRef.current);
  }, []);

  const finishMove = useCallback((forcedPosition) => {
    const current = forcedPosition ?? positionRef.current;
    clearMoveTimers();
    lockedRef.current = false;

    if (current !== 0 && current !== slides.length - 1) return;

    const realPosition = current === 0 ? slides.length - 2 : 1;
    setAnimate(false);
    setCarouselPosition(realPosition);
    rafOneRef.current = window.requestAnimationFrame(() => {
      rafTwoRef.current = window.requestAnimationFrame(() => setAnimate(!reducedMotion));
    });
  }, [clearMoveTimers, reducedMotion, setCarouselPosition, slides.length]);

  const beginMove = useCallback((nextPosition) => {
    if (lockedRef.current) return false;
    lockedRef.current = true;
    setAnimate(!reducedMotion);
    setCarouselPosition(nextPosition);

    if (reducedMotion) {
      finishMove(nextPosition);
      return true;
    }
    fallbackTimerRef.current = window.setTimeout(() => finishMove(), TRANSITION_MS + 80);
    return true;
  }, [finishMove, reducedMotion, setCarouselPosition]);

  const next = useCallback(() => beginMove(positionRef.current + 1), [beginMove]);
  const previous = useCallback(() => beginMove(positionRef.current - 1), [beginMove]);
  const restartAutoplay = useCallback(() => setAutoplayVersion((version) => version + 1), []);
  const manualMove = useCallback((direction) => {
    const moved = direction === 1 ? next() : previous();
    if (moved) restartAutoplay();
  }, [next, previous, restartAutoplay]);

  const goTo = useCallback((index) => {
    if (beginMove(index + 1)) restartAutoplay();
  }, [beginMove, restartAutoplay]);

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
    const timer = window.setInterval(() => next(), 5000);
    return () => window.clearInterval(timer);
  }, [autoplayVersion, next, paused, reducedMotion, tabHidden]);

  useEffect(() => () => clearMoveTimers(), [clearMoveTimers]);

  const onTransitionEnd = (event) => {
    if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
    finishMove();
  };

  const onSwipeEnd = (event) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 45) manualMove(distance < 0 ? 1 : -1);
    touchStart.current = null;
  };

  const realIndex = (position - 1 + tickets.length) % tickets.length;
  return <section className="ticketSection" id="tickets" aria-labelledby="ticket-title">
    <div className="ticketHeading"><p className="ticketEyebrow">Navratri 2026</p><h1 id="ticket-title">Choose Your Pass</h1><p>Pick the pass that makes your celebration feel just right.</p></div>
    <div className="ticketCarousel" role="region" aria-roledescription="carousel" aria-label="Navratri ticket passes" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
      <button type="button" className="ticketArrow ticketArrowLeft" onClick={() => manualMove(-1)} aria-label="Show previous pass"><HiChevronLeft /></button>
      <div className="carousel-viewport" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={onSwipeEnd}>
        <div className="carousel-track" style={{ transform: `translate3d(-${position * 100}%, 0, 0)`, transition: animate && !reducedMotion ? `transform ${TRANSITION_MS}ms ease` : "none" }} onTransitionEnd={onTransitionEnd}>
          {slides.map((ticket, index) => <article className={`carousel-slide ticketSlide ${ticket.id === "vip" ? "ticketSlideVip" : ""}`} key={`${ticket.id}-${index}`} aria-roledescription="slide" aria-label={`${ticket.clone ? (index === 0 ? tickets.length : 1) : index} of ${tickets.length}: ${ticket.name}`} aria-hidden={ticket.clone || undefined}>
            <div className="ticketIdentity">{ticket.id === "vip" && <span className="ticketPopular">Most festive</span>}<h2>{ticket.name}</h2><p className="ticketDescription">{ticket.description}</p></div>
            <ul className="ticketFeatures">{(ticket.features || []).map((feature) => <li key={feature}><HiCheck />{feature}</li>)}</ul>
            <div className="ticketPurchase"><p className="ticketPrice">{formatINR(ticket.price)}<span> / person</span></p><button type="button" className="ticketBookButton" onClick={() => navigate("/login")} tabIndex={ticket.clone ? -1 : undefined}>Book Now</button></div>
          </article>)}
        </div>
      </div>
      <button type="button" className="ticketArrow ticketArrowRight" onClick={() => manualMove(1)} aria-label="Show next pass"><HiChevronRight /></button>
    </div>
    <div className="ticketDots" aria-label="Pass pagination">{tickets.map((ticket, index) => <button type="button" key={ticket.id} className={index === realIndex ? "ticketDot ticketDotActive" : "ticketDot"} onClick={() => goTo(index)} aria-label={`Show ${ticket.name} pass`} aria-current={index === realIndex ? "true" : undefined} />)}</div>
  </section>;
}
