import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import SiteHeader from "../Components/Home/SiteHeader";
import HeroSection from "../Components/Home/HeroSection";
import MemoryGallery from "../Components/Home/MemoryGallery";
import ContactSection from "../Components/Home/ContactSection";
import AboutSection from "../Components/Home/AboutSection";
import BookingFlow from "../Components/Home/BookingFlow";
import TicketCarousel from "../Components/Home/TicketCarousel";
import SiteFooter from "../Components/Home/SiteFooter";
import "../assets/CSS/Home.css";

export default function Home() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  return (
    <div className="publicSite homePage">
      <SiteHeader homeTheme />
      <main id="home">
        <HeroSection />
        <TicketCarousel />
        <AboutSection />
        <BookingFlow />
        <MemoryGallery />
        <ContactSection />
      </main>
      <SiteFooter homeTheme />
    </div>
  );
}
