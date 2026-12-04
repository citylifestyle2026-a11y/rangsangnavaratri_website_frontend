import { useEffect } from "react";
import { Link } from "react-router-dom";
import SiteHeader from "../Components/Home/SiteHeader";

export default function PolicyPage({ title, topic }) {
  useEffect(() => { window.scrollTo(0, 0); }, [title]);
  return (
    <div className="publicSite homePage">
      <SiteHeader homeTheme />
      <main className="sitePolicyContent">
        <h1>{title}</h1>
        <p>For information about {topic}, please contact the event team.</p>
        <Link to="/home#contact">Contact Us</Link>
      </main>
    </div>
  );
}
