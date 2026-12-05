// Single source of truth for "who can see / do what" on the frontend.
//
// Permission names are written "<action> <resource>" (e.g. "read booking",
// "create event") and come from the logged-in person's Role. They may be
// sent as `permissionNames` / `permissions`, or populated on `role.permissions`.
// Older accounts may only have the two legacy names ("Entry Report", "QR
// Pass"), which are translated below so both styles keep working.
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

const getPermissionNames = (user) => {
  const candidates = [
    user?.permissionNames,
    user?.roleId?.permissionNames,
    user?.roleId?.permissions,
    user?.role?.permissionNames,
    user?.role?.permissions,
    user?.permissions,
  ].filter(Array.isArray);

  return candidates.find((permissions) => permissions.length > 0) ?? candidates[0] ?? null;
};

export const getRoleName = (...users) => {
  const candidates = [
    ...users.map((user) => user?.roleName),
    ...users.map((user) =>
      typeof user?.roleId === "object" ? user.roleId?.name ?? user.roleId?.role : null
    ),
    ...users.map((user) =>
      typeof user?.role === "object" ? user.role?.name ?? user.role?.role : null
    ),
    ...users.map((user) => (typeof user?.role === "string" ? user.role : null)),
    ...users.map((user) => (typeof user?.roleId === "string" ? user.roleId : null)),
  ];

  return candidates.find((name) => typeof name === "string" && name.trim())?.trim() || "";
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
  eventCreate: { permission: "create event" },
  // Create Event page is also used for editing an event.
  eventForm: { permission: ["create event", "update event"] },
  ticketType: { permission: "read ticketType" },
  booking: { permission: "read booking" },
  bookingUpdate: { permission: "update booking" },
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
  ["/create-event", ACCESS.eventCreate],
  ["/ticket-management", ACCESS.ticketType],
  ["/crew", ACCESS.crew],
  ["/crew-categories", ACCESS.crewCategory],
  ["/staff", ACCESS.user],
  ["/role", ACCESS.role],
  ["/permission", ACCESS.permission],
  ["/entry-report", ACCESS.entryReport],
];

export const NO_ACCESS_PATH = "/no-access";

// Builds access only from the latest profile returned by the server.
// Missing profile permissions grant no access; cached login values are not
// an authorization source.
export const buildAccess = (profile) => {
  const roleName = getRoleName(profile);
  const role = typeof roleName === "string" ? roleName.trim().toLowerCase() || null : null;
  const isAdmin = role === "admin";

  const rawNames = getPermissionNames(profile) ?? [];
  const granted = new Set(
    rawNames
      .map((permission) =>
        normalize(
          typeof permission === "string"
            ? permission
            : permission?.name ?? permission?.permission?.name
        )
      )
      .filter(Boolean)
  );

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

// Stored permission names stay unchanged; this only changes their UI label.
export const permissionLabel = (name) => String(name ?? "").replace(/\buser\b/gi, "staff");
