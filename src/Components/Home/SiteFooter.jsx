import { HiMail, HiLocationMarker, HiPhone } from "react-icons/hi";
import { FaFacebookF, FaInstagram, FaYoutube } from "react-icons/fa";
import { Link } from "react-router-dom";
import logo from "../../assets/images/logo/shubh-avsar-logo.png";

export default function SiteFooter() {
  const year = new Date().getFullYear();
  return <footer className="siteFooter"><div className="siteFooterGrid">
    <div><img className="siteFooterLogo" src={logo} alt="Shubh Avsar" /><p>Celebrating tradition, music, and unforgettable Navratri nights together.</p><div className="siteSocialLinks"><a href="#facebook" aria-label="Facebook"><FaFacebookF /></a><a href="#instagram" aria-label="Instagram"><FaInstagram /></a><a href="#youtube" aria-label="YouTube"><FaYoutube /></a></div></div>
    <div><h2>Quick links</h2><nav className="siteFooterLinks" aria-label="Footer navigation"><Link to="/home">Home</Link><a href="#tickets">Tickets</a><Link to="/booking">Booked Tickets</Link><a href="#contact">Contact</a></nav></div>
    <div id="contact"><h2>Contact</h2><address className="siteContact"><a href="mailto:hello@shubhavsar.in"><HiMail />hello@shubhavsar.in</a><a href="tel:+919000000000"><HiPhone />+91 90000 00000</a><span><HiLocationMarker />Your celebration venue, India</span></address></div>
  </div><div className="siteFooterBottom">© {year} Shubh Avsar. All rights reserved.</div></footer>;
}
