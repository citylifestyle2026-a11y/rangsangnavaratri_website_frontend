// Single source of truth for "who can see / do what" on the frontend.
//
// Permission names are written "<action> <resource>" (e.g. "read booking",
// "create event") and come from the logged-in person's Role. The backend
// sends them as `permissionNames` on login and on /auth/profile. Older
// accounts may only have the two legacy names ("Entry Report", "QR Pass"),
// which are translated below so both styles keep working.
//
// Admin accounts (role === "admin") are never limited by permissions.

export const LEGACY_TO_NEW = {
  "Entry Report": "read entryReport",
  "QR Pass": "scan qrPass",
};

const normalize = (name) => {
  if (typeof name !== "string") return "";
  const mapped = LEGACY_TO_NEW[name] || name;
  // Case-insensitive: a permission created as "Read Booking" must still
  // match "read booking".
  return mapped.trim().toLowerCase();
};

// What a page / menu item needs.
//   permission : string, or an array meaning "any one of these"
//   adminOnly  : true -> only Admin accounts (no permission exists for it)
//
// App.jsx (routes), Sidebar.jsx (menu) and getLandingPath (where to send
// someone after login) all read this one object, so they can never disagree.
export const ACCESS = {
  dashboard: { permission: "read dashboard" },
  event: { permission: "read event" },
  // Create Event page is also used for editing an event.
  eventForm: { permission: ["create event", "update event"] },
  ticketType: { permission: "read ticketType" },
  booking: { permission: "read booking" },
  user: { permission: "read user" },
  role: { permission: "read role" },
  permission: { permission: "read permission" },
  entryReport: { permission: "read entryReport" },
  crew: { permission: "read crew" },
  crewCategory: { permission: "read crewCategory" },

  // No matching permission exists for these -> Admin only.
  admin: { adminOnly: true },
  income: { adminOnly: true },
  expense: { adminOnly: true },
};

// The page a person lands on after login (or when they open a page they
// are not allowed to see): the first of these they have access to.
const LANDING_ORDER = [
  ["/dashboard", ACCESS.dashboard],
  ["/booking", ACCESS.booking],
  ["/event", ACCESS.event],
  ["/crew", ACCESS.crew],
  ["/crew-categories", ACCESS.crewCategory],
  ["/user", ACCESS.user],
  ["/role", ACCESS.role],
  ["/permission", ACCESS.permission],
  ["/entry-report", ACCESS.entryReport],
];

export const NO_ACCESS_PATH = "/no-access";

// Builds the access object from the redux auth state. Fields are resolved
// one by one (live `profile` first, then the `user` cached at login) so a
// gap in one response can't blank out a value the other still has.
export const buildAccess = (profile, authUser) => {
  const role = profile?.role ?? authUser?.role ?? null;
  const isAdmin = role === "admin";

  const rawNames = Array.isArray(profile?.permissionNames)
    ? profile.permissionNames
    : Array.isArray(authUser?.permissionNames)
    ? authUser.permissionNames
    : Array.isArray(profile?.permissions)
    ? profile.permissions
    : Array.isArray(authUser?.permissions)
    ? authUser.permissions
    : [];

  const granted = new Set(rawNames.map(normalize).filter(Boolean));

  // `required` may be a string or an array (any one of them is enough).
  const can = (required) => {
    if (isAdmin) return true;
    const list = Array.isArray(required) ? required : [required];
    return list.some((name) => granted.has(normalize(name)));
  };

  // `rule` is one entry of ACCESS above.
  const allows = (rule) => {
    if (!rule) return true;
    if (rule.adminOnly) return isAdmin;
    if (rule.permission) return can(rule.permission);
    return true;
  };

  const landingPath = () => {
    const match = LANDING_ORDER.find(([, rule]) => allows(rule));
    return match ? match[0] : NO_ACCESS_PATH;
  };

  return { role, isAdmin, can, allows, landingPath };
};
