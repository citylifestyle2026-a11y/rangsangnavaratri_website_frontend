import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

import { buildAccess } from "../utilits/permissions";

// Gates a group of routes.
//
//   <ProtectedRoute />                         any logged-in person
//   <ProtectedRoute {...ACCESS.booking} />     needs the "read booking" permission
//   <ProtectedRoute adminOnly />               Admin accounts only
//
// `permission` is a permission name, or an array meaning "any one of these".
// Admin accounts always pass a `permission` check (same as the backend).
//
// `allowRoles` (optional) limits a route to specific account types
// (checked against `role`, not permissions). Not used by any route today.
//
// A person who is not allowed is sent to the first page they DO have access
// to (e.g. a "booking" role goes to /booking), or to /no-access if they have
// no page at all. Because that page is always one they may open, this can
// never turn into a redirect loop.
//
// Current-user source: the live `profile` (loaded by getProfile() on app
// start) with the `user` cached at login as fallback, so there is no flash
// of "no access" right after a refresh.
const ProtectedRoute = ({ permission = null, adminOnly = false, allowRoles = null }) => {
  const token = localStorage.getItem("token");

  const profile = useSelector((state) => state.auth.profile);
  const authUser = useSelector((state) => state.auth.user);
  const profileError = useSelector((state) => state.auth.profileError);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const access = buildAccess(profile, authUser);

  let allowed = access.allows({ permission, adminOnly });

  if (allowed && allowRoles && !allowRoles.includes(access.role)) {
    allowed = false;
  }

  if (!allowed) {
    // The permissions cached at login can be out of date (an Admin may have
    // changed this person's role since). Until the fresh profile has
    // arrived, wait instead of bouncing them away from a page they may now
    // be allowed to open.
    const profileSettled = Boolean(profile) || Boolean(profileError);

    if (!profileSettled) {
      return null;
    }

    return <Navigate to={access.landingPath()} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
