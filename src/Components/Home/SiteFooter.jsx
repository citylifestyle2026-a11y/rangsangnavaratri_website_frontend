import { HiMail, HiLocationMarker, HiPhone } from "react-icons/hi";
import { FaFacebookF, FaInstagram, FaYoutube } from "react-icons/fa";
import { Link } from "react-router-dom";
import logo from "../../assets/images/logo/shubh-avsar-logo.png";

export default function SiteFooter({ homeTheme = false }) {
  const year = new Date().getFullYear();
  return <footer className={`siteFooter${homeTheme ? " siteFooter--homeTheme" : ""}`}><div className="siteFooterGrid">
    <div><img className="siteFooterLogo" src={logo} alt="Shubh Avsar" /><p>Celebrating tradition, music, and unforgettable Navratri nights together.</p><div className="siteSocialLinks"><a href="#facebook" aria-label="Facebook"><FaFacebookF /></a><a href="#instagram" aria-label="Instagram"><FaInstagram /></a><a href="#youtube" aria-label="YouTube"><FaYoutube /></a></div></div>
    <div><h2>Quick links</h2><nav className="siteFooterLinks" aria-label="Footer navigation"><Link to="/home">Home</Link><a href="#tickets">Tickets</a><Link to="/my-tickets">Booked Tickets</Link><a href="#contact">Contact</a></nav></div>
    <div><h2>Contact</h2><address className="siteContact"><a href="mailto:mgmculturalnavratri23@gmail.com"><HiMail />mgmculturalnavratri23@gmail.com</a><a href="tel:+918980009014"><HiPhone />+91 89800 09014</a><span><HiLocationMarker />Seasons Hotel, Rajkot</span></address></div>
  </div><div className="siteFooterBottom">© {year} Shubh Avsar. All rights reserved.</div></footer>;
}
