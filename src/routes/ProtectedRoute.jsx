import { Navigate, Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { buildAccess } from "../utilits/permissions";
import { getProfile } from "../redux/auth/authSlice";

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
// Permission checks wait for the fresh server profile; cached login
// permissions are never used to authorize a protected route.
const ProtectedRoute = ({ permission = null, adminOnly = false, allowRoles = null }) => {
  const token = localStorage.getItem("token");
  const dispatch = useDispatch();

  const profile = useSelector((state) => state.auth.profile);
  const profileLoading = useSelector((state) => state.auth.profileLoading);
  const profileError = useSelector((state) => state.auth.profileError);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const needsPermission = Boolean(permission) || adminOnly;
  if (needsPermission && profileLoading) {
    return null;
  }

  if (needsPermission && profileError) {
    return (
      <main role="alert" style={{ maxWidth: 560, margin: "15vh auto", padding: 24 }}>
        <h1>Unable to verify access</h1>
        <p>{profileError}</p>
        <button type="button" onClick={() => dispatch(getProfile())}>
          Retry
        </button>
      </main>
    );
  }

  if (needsPermission && !profile) return null;

  // Only the fresh server profile grants access. The login/localStorage
  // copy is display/bootstrap data and may contain permissions from an old
  // role configuration.
  const access = buildAccess(profile);

  let allowed = access.allows({ permission, adminOnly });

  if (allowed && allowRoles && !allowRoles.includes(access.role)) {
    allowed = false;
  }

  if (!allowed) {
    return <Navigate to={access.landingPath()} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
