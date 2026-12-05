import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "../../assets/images/logo/shubh-avsar-logo.png";
import { clearAuth } from "../../redux/auth/authSlice";
import EditProfileModal from "../EditProfileModal";
import ProfileMenu from "./ProfileMenu";
import { clearCustomerAuth } from "../../redux/customerAuth/customerAuthSlice";
import customerApi from "../../api/customerApi";
import { showError } from "../../utilits/toast";
import { helpline } from "../../data/helpline";

const siteLinks = [
  ["Home", "/home#home"],
  ["About", "/home#about"],
  ["Gallery", "/home#gallery"],
  ["Privacy Policy", "/privacy-policy"],
  ["Refund Policy", "/refund-policy"],
  ["Contact Us", "/home#contact"],
];

export default function SiteHeader({ homeTheme = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const activeLink = location.pathname === "/home"
    ? "/home" + (location.hash || "#home")
    : location.pathname;
  const profile = useSelector((state) => state.auth.profile);
  const authUser = useSelector((state) => state.auth.user);
  const customerProfile = useSelector((state) => state.customerAuth.profile);
  const customerToken = useSelector((state) => state.customerAuth.token);
  const user = customerToken ? customerProfile : (profile || authUser);
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!customerToken) {
      return undefined;
    }

    let active = true;
    const refreshUnreadCount = async () => {
      try {
        const { data } = await customerApi.get("/customer/notifications", { params: { limit: 1 } });
        if (active) setUnreadCount(data.unreadCount || 0);
      } catch (error) {
        const mobileVerificationRequired = error.response?.status === 403
          && /verify your mobile number/i.test(error.response?.data?.message || "");
        if (error.response?.status !== 401 && !mobileVerificationRequired) {
          showError(error.response?.data?.message || "Unable to load notification count.");
        }
      }
    };

    refreshUnreadCount();
    window.addEventListener("customer-notifications-changed", refreshUnreadCount);
    return () => {
      active = false;
      window.removeEventListener("customer-notifications-changed", refreshUnreadCount);
    };
  }, [customerToken]);

  const logout = () => {
    if (customerToken) {
      dispatch(clearCustomerAuth());
      navigate("/home", { replace: true });
    } else {
      dispatch(clearAuth());
      navigate("/login", { replace: true });
    }
  };

  return <>
    <header className={`siteHeader${homeTheme ? " siteHeader--homeTheme" : ""}`}>
      <Link className="siteLogoLink" to="/home" aria-label="Shubh Avsar home"><img src={logo} alt="Shubh Avsar" /></Link>
      <nav className="sitePrimaryNav" aria-label="Main navigation"
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false); }}
        onKeyDown={event => {
          if (event.key === "Escape" && menuOpen) {
            event.currentTarget.querySelector("button").focus();
            setMenuOpen(false);
          }
        }}>
        <button type="button" className="siteMenuToggle" aria-expanded={menuOpen}
          aria-controls="site-primary-links" onClick={() => setMenuOpen(open => !open)}>Menu</button>
        <div id="site-primary-links" className="sitePrimaryLinks" data-open={menuOpen}>
          {siteLinks.map(([label, to]) => <Link key={to} to={to}
            aria-current={to === activeLink ? (to.includes("#") ? "location" : "page") : undefined}
            onClick={() => {
            setMenuOpen(false);
            if (to === location.pathname + location.hash) {
              document.getElementById(location.hash.slice(1))?.scrollIntoView();
            }
          }}><span>{label}</span></Link>)}
          <a href={helpline.href} aria-label={`Call 24/7 Helpline at ${helpline.number}`} onClick={() => setMenuOpen(false)}>
            <span>24/7 Helpline</span>
          </a>
        </div>
      </nav>
      <nav className="siteHeaderActions" aria-label="Account navigation">
        {customerToken ? (
          <ProfileMenu
            user={customerProfile}
            activeItem={{
              "/my-tickets": "tickets",
              "/notifications": "notifications",
              "/my-profile": "profile",
            }[location.pathname]}
            onBookedTickets={() => navigate("/my-tickets")}
            onNotification={() => navigate("/notifications")}
            notificationCount={unreadCount}
            onEditProfile={() => navigate("/my-profile")}
            onLogout={logout}
          />
        ) : user ? (
          <ProfileMenu user={user} onBookedTickets={() => navigate("/my-tickets")} onNotification={() => {}} onEditProfile={() => setEditing(true)} onLogout={logout} />
        ) : (
          <>
            <button type="button" className="siteLoginButton" onClick={() => navigate("/customer/login")}>Login</button>
          </>
        )}
      </nav>
    </header>
    {editing && !customerToken && user && <EditProfileModal user={{ name: user.name || "", email: user.email || "", mobile: user.mobile || "", role: user.role?.name || user.role || "User", avatar: user.profileImage || "" }} onClose={() => setEditing(false)} />}
  </>;
}
