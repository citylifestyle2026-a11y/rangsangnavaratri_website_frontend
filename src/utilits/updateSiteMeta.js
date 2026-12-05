import faviconUrl from "../assets/images/logo/shubh-avsar-favicon.png";

// Browser tab title + icon for the whole app.
// Tab title looks like "Crew Members | Shubh Avsar".

const APP_NAME = "Shubh Avsar";

// First match wins, so longer / more specific paths come first.
const PAGE_TITLES = [
  ["/login", "Login"],
  ["/dashboard", "Dashboard"],
  ["/crew-categories", "Crew Category"],
  ["/crew", "Crew Members"],
  ["/create-event", "Event"],
  ["/view-event", "Event Details"],
  ["/ticket-type", "Ticket Types"],
  ["/event", "Events"],
  ["/booking-list", "Booking List"],
  ["/view-booking", "Booking Details"],
  ["/register-users", "Registered Users"],
  ["/booking", "Manual Booking"],
  ["/entry-report", "Entry Report"],
  ["/income", "Incomes"],
  ["/expense", "Expenses"],
  ["/staff", "Staff"],
  ["/user", "Staff"],
  ["/role", "Roles"],
  ["/permission", "Permissions"],
  ["/admin", "Admins"],
  ["/profile", "Profile"],
  ["/no-access", "No Access"],
];

const setIcon = (rel, href, extra = {}) => {
  let link = document.querySelector(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }
  Object.assign(link, extra);
  link.href = href;
};

export const updateSiteMeta = (pathname = "") => {
  const match = PAGE_TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  document.title = match ? `${match[1]} | ${APP_NAME}` : APP_NAME;

  // Replaces whatever icon index.html shipped with.
  setIcon("icon", faviconUrl, { type: "image/png" });
  setIcon("apple-touch-icon", faviconUrl);
};
