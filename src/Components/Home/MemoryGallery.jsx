import { useCallback, useEffect, useRef, useState } from "react";
import { HiChevronLeft, HiChevronRight, HiSparkles } from "react-icons/hi";
import image1 from "../../assets/images/1.jpg";
import image2 from "../../assets/images/2.jpg";
import image3 from "../../assets/images/3.jpg";
import image4 from "../../assets/images/4.jpg";
import image5 from "../../assets/images/5.jpg";

const MEMORIES = [
  { image: image1, title: "Garba Ground", alt: "Navratri celebration on the garba ground" },
  { image: image2, title: "Live Performance", alt: "Live Navratri performance" },
  { image: image3, title: "Grand Stage", alt: "Grand stage at a Navratri celebration" },
  { image: image4, title: "Mandli Night", alt: "Navratri mandli night celebration" },
  { image: image5, title: "Crowd Energy", alt: "Dancers enjoying a Navratri celebration" },
];

const AUTO_DELAY = 3800;

function getOffset(index, activeIndex, length) {
  let offset = index - activeIndex;
  if (offset > length / 2) offset -= length;
  if (offset < -length / 2) offset += length;
  return offset;
}

export default function MemoryGallery() {
  const [activeIndex, setActiveIndex] = useState(2);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStart = useRef(null);

  const move = useCallback((direction) => {
    setActiveIndex((current) => (current + direction + MEMORIES.length) % MEMORIES.length);
  }, []);

  const goTo = useCallback((index) => setActiveIndex(index), []);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(motionQuery.matches);
    syncMotion();
    motionQuery.addEventListener("change", syncMotion);
    return () => motionQuery.removeEventListener("change", syncMotion);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return undefined;
    const timer = window.setInterval(() => move(1), AUTO_DELAY);
    return () => window.clearInterval(timer);
  }, [move, paused, reducedMotion]);

  const onTouchEnd = (event) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 35) move(distance < 0 ? 1 : -1);
    touchStart.current = null;
  };

  return <section className="memoryGallery" id="gallery" aria-labelledby="memory-gallery-title">
    <div className="memoryGallery__lights" aria-hidden="true" />
    <div className="memoryGallery__rings" aria-hidden="true" />
    <div className="memoryGallery__particles" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
    <header className="memoryGallery__heading">
      <p className="memoryGallery__eyebrow">Throwback</p>
      <h2 id="memory-gallery-title"><span>Past Nights,</span> <strong>Forever Memories</strong></h2>
      <p>Relive the magical moments of Navratri celebrations with unforgettable memories.</p>
      <div className="memoryGallery__ornament" aria-hidden="true"><span /><HiSparkles /><span /></div>
    </header>

    <div className="memoryGallery__carousel" role="region" aria-roledescription="carousel" aria-label="Navratri memory gallery" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
      <button type="button" className="memoryGallery__arrow memoryGallery__arrow--previous" onClick={() => move(-1)} aria-label="Show previous memory"><HiChevronLeft /></button>
      <div className="memoryGallery__stage" onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
        {MEMORIES.map((memory, index) => {
          const offset = getOffset(index, activeIndex, MEMORIES.length);
          const position = offset === 0 ? "active" : offset === -1 ? "left" : offset === -2 ? "farLeft" : offset === 1 ? "right" : "farRight";
          const isActive = index === activeIndex;
          return <article className={`memoryGallery__card memoryGallery__card--${position}`} key={memory.title} aria-roledescription="slide" aria-label={`${index + 1} of ${MEMORIES.length}: ${memory.title}`} aria-hidden={!isActive}>
            {isActive && <span className="memoryGallery__featured">Highlight</span>}
            <img src={memory.image} alt={memory.alt} draggable="false" />
            <div className="memoryGallery__caption">{memory.title}</div>
          </article>;
        })}
      </div>
      <button type="button" className="memoryGallery__arrow memoryGallery__arrow--next" onClick={() => move(1)} aria-label="Show next memory"><HiChevronRight /></button>
    </div>

    <div className="memoryGallery__pagination" aria-label="Gallery pagination">
      {MEMORIES.map((memory, index) => <button type="button" key={memory.title} className={activeIndex === index ? "memoryGallery__dot memoryGallery__dot--active" : "memoryGallery__dot"} onClick={() => goTo(index)} aria-label={`Show ${memory.title}`} aria-current={activeIndex === index ? "true" : undefined} />)}
    </div>
  </section>;
}
