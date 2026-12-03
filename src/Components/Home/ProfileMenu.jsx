import { useEffect, useRef, useState } from "react";
import { HiChevronDown, HiOutlineBell, HiOutlineClipboardList, HiOutlineLogout, HiOutlinePencil } from "react-icons/hi";

const initialsFor = (name) =>
  (name || "User").split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

export default function ProfileMenu({ user, onBookedTickets, onNotification, onEditProfile, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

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
        {user?.profileImage ? <img src={user.profileImage} alt="" /> : <span>{initialsFor(user?.name)}</span>}
        <HiChevronDown className={open ? "siteCaret siteCaretOpen" : "siteCaret"} aria-hidden="true" />
      </button>
      {open && (
        <div className="siteProfileDropdown" role="menu" aria-label="Profile options">
          <button type="button" role="menuitem" onClick={select(onBookedTickets)}><HiOutlineClipboardList /> Booked Tickets</button>
          <button type="button" role="menuitem" onClick={select(onNotification)}><HiOutlineBell /> Notification</button>
          <button type="button" role="menuitem" onClick={select(onEditProfile)}><HiOutlinePencil /> Edit Profile</button>
          <div className="siteMenuDivider" role="separator" />
          <button type="button" role="menuitem" className="siteLogoutItem" onClick={select(onLogout)}><HiOutlineLogout /> Log out</button>
        </div>
      )}
    </div>
  );
}
