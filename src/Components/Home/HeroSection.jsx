import { useEffect, useState } from "react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi";
import "../../assets/CSS/ArtistBanner.css";

const files = import.meta.glob("../../assets/images/img*.{png,jpg,jpeg}", {
  eager: true,
  import: "default",
});
const descriptions = {
  1: "Silhouette of Durga above a crowd in golden light",
  2: "Durga and her lion beneath an ornate golden arch",
};
const slides = Object.entries(files)
  .flatMap(([path, src]) => {
    const match = path.match(/\/img(\d+)\.[^.]+$/);
    return match ? [{ number: Number(match[1]), src }] : [];
  })
  .sort((a, b) => a.number - b.number);

function BannerSlider({ images }) {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [revision, setRevision] = useState(0);
  const count = images.length;

  useEffect(() => {
    if (hovered || count < 2) return;
    const timer = window.setInterval(() => setActive(i => (i + 1) % count), 5000);
    return () => window.clearInterval(timer);
  }, [count, hovered, revision]);

  function select(index) {
    setActive((index + count) % count);
    setRevision(value => value + 1);
  }

  if (!count) return null;
  return (
    <section className="artistHero" aria-label="Navratri promotional banners" aria-roledescription="carousel">
      <div className="artistHero__inner" onPointerEnter={e => setHovered(e.pointerType === "mouse")} onPointerLeave={() => setHovered(false)}>
        <div className="artistHero__frame">
          {images.map(({ number, src }, i) => (
            <img key={src} src={src} loading="eager" fetchPriority={i === 0 ? "high" : "auto"}
              alt={descriptions[number] ?? `Navratri promotional artwork ${number}`}
              aria-hidden={i !== active} className={i === active ? "is-active" : ""} />
          ))}
          <span className="artistHero__corner" aria-hidden="true">❧</span>
          <span className="artistHero__corner artistHero__corner--end" aria-hidden="true">❧</span>
        </div>
        {count > 1 && <div className="artistHero__controls">
          <button type="button" className="artistHero__arrow" aria-label="Previous banner" onClick={() => select(active - 1)}><HiChevronLeft /></button>
          {images.map(({ src }, i) => <button key={src} type="button" className="artistHero__dot"
            aria-label={`Show banner ${i + 1}`} aria-current={i === active ? "true" : undefined} onClick={() => select(i)} />)}
          <button type="button" className="artistHero__arrow" aria-label="Next banner" onClick={() => select(active + 1)}><HiChevronRight /></button>
        </div>}
      </div>
    </section>
  );
}

export default function HeroSection() {
  return <BannerSlider images={slides} />;
}
