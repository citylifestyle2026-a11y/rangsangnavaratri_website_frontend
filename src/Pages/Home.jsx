import SiteHeader from "../Components/Home/SiteHeader";
import HeroSection from "../Components/Home/HeroSection";
import TicketCarousel from "../Components/Home/TicketCarousel";
import SiteFooter from "../Components/Home/SiteFooter";
import "../assets/CSS/Home.css";

export default function Home() {
  return <div className="publicSite"><SiteHeader /><main><HeroSection /><TicketCarousel /></main><SiteFooter /></div>;
}
