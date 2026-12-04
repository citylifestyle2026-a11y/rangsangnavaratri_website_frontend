import { useEffect, useRef, useState } from "react";
import { HiChevronDown, HiOutlineBell, HiOutlineClipboardList, HiOutlineLogout, HiOutlinePencil } from "react-icons/hi";
import { resolveCustomerProfileImageUrl } from "../../utilits/customerProfileImage";
import "../../assets/CSS/CustomerAccountTheme.css";

const initialsFor = (name) =>
  (name || "User").split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

export default function ProfileMenu({ user, onBookedTickets, onNotification, onEditProfile, onLogout, notificationCount = 0, activeItem }) {
  const [open, setOpen] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState("");
  const menuRef = useRef(null);
  const profileImageUrl = resolveCustomerProfileImageUrl(user?.profileImage);
  const imageFailed = failedImageUrl === profileImageUrl;

  useEffect(() => {
    const closeMenu = (event) => {
      if (event.type === "keydown" && event.key !== "Escape") return;
      if (event.type === "pointerdown" && menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", closeMenu);
    document.addEventListener("keydown", closeMenu);
    return () => {
      document.removeEventListener("pointerdown", closeMenu);
      document.removeEventListener("keydown", closeMenu);
    };
  }, []);

  const select = (action) => () => {
    setOpen(false);
    action();
  };

  return (
    <div className="siteProfileMenu" ref={menuRef}>
      <button type="button" className="siteAvatarButton" onClick={() => setOpen((value) => !value)} aria-haspopup="menu" aria-expanded={open} aria-label="Open profile menu">
        {profileImageUrl && !imageFailed ? (
          <img src={profileImageUrl} alt="" onError={() => setFailedImageUrl(profileImageUrl)} />
        ) : (
          <span>{initialsFor(user?.name)}</span>
        )}
        <HiChevronDown className={open ? "siteCaret siteCaretOpen" : "siteCaret"} aria-hidden="true" />
      </button>
      {open && (
        <div className="siteProfileDropdown" role="menu" aria-label="Profile options">
          {user?.name && <div className="siteProfileDropdownUserName" role="presentation">{user.name}</div>}
          <button type="button" role="menuitem" className={activeItem === "tickets" ? "siteProfileDropdownActive" : undefined} aria-current={activeItem === "tickets" ? "page" : undefined} onClick={select(onBookedTickets)}><HiOutlineClipboardList /> Booked Tickets</button>
          <button type="button" role="menuitem" className={activeItem === "notifications" ? "siteProfileDropdownActive" : undefined} aria-current={activeItem === "notifications" ? "page" : undefined} onClick={select(onNotification)}><HiOutlineBell /> Notifications{notificationCount > 0 && <span className="accountUnread" aria-label={`${notificationCount} unread`}>{notificationCount}</span>}</button>
          <button type="button" role="menuitem" className={activeItem === "profile" ? "siteProfileDropdownActive" : undefined} aria-current={activeItem === "profile" ? "page" : undefined} onClick={select(onEditProfile)}><HiOutlinePencil /> Edit Profile</button>
          <div className="siteMenuDivider" role="separator" />
          <button type="button" role="menuitem" className="siteLogoutItem" onClick={select(onLogout)}><HiOutlineLogout /> Log out</button>
        </div>
      )}
    </div>
  );
}
