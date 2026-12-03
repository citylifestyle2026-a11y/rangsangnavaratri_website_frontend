import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../assets/images/logo/shubh-avsar-logo.png";
import { clearAuth } from "../../redux/auth/authSlice";
import EditProfileModal from "../EditProfileModal";
import ProfileMenu from "./ProfileMenu";

export default function SiteHeader() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const profile = useSelector((state) => state.auth.profile);
  const authUser = useSelector((state) => state.auth.user);
  const user = profile || authUser;
  const [editing, setEditing] = useState(false);

  const goToLogin = () => navigate("/login");
  const logout = () => {
    dispatch(clearAuth());
    navigate("/login", { replace: true });
  };

  return <>
    <header className="siteHeader">
      <Link className="siteLogoLink" to="/home" aria-label="Shubh Avsar home"><img src={logo} alt="Shubh Avsar" /></Link>
      <nav className="siteHeaderActions" aria-label="Account navigation">
        {user ? <ProfileMenu user={user} onBookedTickets={() => navigate("/booking")} onNotification={() => {}} onEditProfile={() => setEditing(true)} onLogout={logout} /> : <button type="button" className="siteLoginButton" onClick={goToLogin}>Login</button>}
      </nav>
    </header>
    {editing && user && <EditProfileModal user={{ name: user.name || "", email: user.email || "", mobile: user.mobile || "", role: user.role?.name || user.role || "User", avatar: user.profileImage || "" }} onClose={() => setEditing(false)} />}
  </>;
}
