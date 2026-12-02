import { useMemo } from "react";
import { useSelector } from "react-redux";

import { buildAccess } from "../utilits/permissions";

// Current person's access, kept up to date with the redux auth state.
//
//   const { can, isAdmin } = usePermissions();
//   can("create booking")              -> true / false
//   can(["create event", "update event"]) -> true if they have either
//
// Admins always get `true`.
export default function usePermissions() {
  const profile = useSelector((state) => state.auth.profile);
  const profileLoading = useSelector((state) => state.auth.profileLoading);
  const profileError = useSelector((state) => state.auth.profileError);

  return useMemo(() => {
    const ready = Boolean(profile) && !profileLoading && !profileError;
    const access = ready ? buildAccess(profile) : buildAccess(null);

    return { ...access, ready };
  }, [profile, profileLoading, profileError]);
}
