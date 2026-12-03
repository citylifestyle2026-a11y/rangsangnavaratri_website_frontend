import { HiOutlineMenu, HiOutlineLogout } from "react-icons/hi";
import { LuScanQrCode } from "react-icons/lu";
import "../assets/CSS/Header.css";
import QRScannerModal from "./QRScanner/QRScannerModal";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { clearAuth } from "../redux/auth/authSlice";
import Swal from "sweetalert2";
import usePermissions from "../hooks/usePermissions";
import { Box, MenuItem, Select as MuiSelect } from "@mui/material";
import { getAllEvents } from "../redux/event/eventThunk";
import { setSelectedEventId } from "../redux/event/eventSlice";

const getEventTime = (value) => {
  if (typeof value !== "string" || !value.trim()) return null;
  const text = value.trim();
  const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
  const time = new Date(hasOffset ? text : `${text}+05:30`).getTime();
  return Number.isFinite(time) ? time : null;
};

const isExpired = (event, now = Date.now()) => {
  const endTime = getEventTime(event?.endDateTime);
  return endTime !== null && now > endTime;
};

export default function Header({ title = "Dashboard" }) {
  const [openScanner, setOpenScanner] = useState(false);
  const [eventStatusNow, setEventStatusNow] = useState(() => Date.now());

  const profile = useSelector((state) => state.auth.profile);
  const authUser = useSelector((state) => state.auth.user);
  const token = useSelector((state) => state.auth.token);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { events, loading: eventsLoading, selectedEventId } = useSelector(
    (state) => state.event
  );
  const currentPath = location.pathname.replace(/\/+$/, "") || "/";
  const showEventSelector = ["/dashboard", "/income", "/expense"].includes(
    currentPath
  );

  useEffect(() => {
    if (showEventSelector) {
      dispatch(getAllEvents({ page: 1, limit: 1000, search: "" }));
    }
  }, [dispatch, showEventSelector]);

  useEffect(() => {
    if (!showEventSelector || eventsLoading) return;

    const availableEvents = Array.isArray(events) ? events : [];
    if (availableEvents.length === 0) {
      if (selectedEventId) dispatch(setSelectedEventId(""));
      return;
    }

    if (
      selectedEventId &&
      availableEvents.some((event) => event._id === selectedEventId)
    ) {
      return;
    }

    const now = Date.now();
    const eligible = availableEvents
      .filter((event) => event.isActive === true)
      .map((event) => ({
        event,
        startTime: getEventTime(event.startDateTime),
        endTime: getEventTime(event.endDateTime),
      }))
      .filter(
        ({ endTime }) => endTime !== null && endTime > now
      );

    const running = eligible.filter(
      ({ startTime }) => startTime !== null && startTime <= now
    );
    const upcoming = eligible
      .filter(({ startTime }) => startTime !== null && startTime > now)
      .sort((a, b) => a.startTime - b.startTime);

    const nextEvent =
      running.length === 1
        ? running[0].event
        : upcoming.length === 1
          ? upcoming[0].event
          : null;

    dispatch(setSelectedEventId(nextEvent?._id || ""));
  }, [dispatch, events, eventsLoading, selectedEventId, showEventSelector]);

  const eventOptions = useMemo(() => {
    return (Array.isArray(events) ? events : []).map((event) => ({
      value: event._id,
      title: event.title,
      expired: isExpired(event, eventStatusNow),
    }));
  }, [events, eventStatusNow]);

  useEffect(() => {
    if (!showEventSelector) return;

    let timerId;
    const refreshStatus = () => {
      if (timerId) window.clearTimeout(timerId);
      const now = Date.now();
      setEventStatusNow(now);

      const nextEndTime = (Array.isArray(events) ? events : [])
        .map((event) => getEventTime(event.endDateTime))
        .filter((endTime) => endTime !== null && endTime > now)
        .reduce((nearest, endTime) => Math.min(nearest, endTime), Infinity);

      if (Number.isFinite(nextEndTime)) {
        timerId = window.setTimeout(
          refreshStatus,
          Math.min(Math.max(0, nextEndTime - now) + 25, 2147483647)
        );
      }
    };

    refreshStatus();
    return () => {
      if (timerId) window.clearTimeout(timerId);
    };
  }, [events, showEventSelector]);

  const selectedEvent = eventOptions.find(
    (option) => option.value === selectedEventId
  );

  // Current logged-in user
  // Prefer profile API data, otherwise use login data
  const currentUser = profile || authUser;

  // Resolved per-field, not by picking `profile` OR `authUser` wholesale —
  // see the matching comment in Sidebar.jsx. If /auth/profile ever omits
  // role/permissions for a Checker while `authUser` (from login) still has
  // them, an all-or-nothing pick would silently blank both out.
  const { role, can } = usePermissions();

  // Admin can always scan. Everyone else needs the "scan qrPass"
  // permission (the old "QR Pass" name is still understood).
  const canScanQr = can("scan qrPass");

  // Checker's header is locked to the QR Scanner action only — the
  // profile image becomes display-only (no click, no navigation to
  // /profile) for this role. Logout is intentionally left available for
  // every role, Checker included, since there's otherwise no way to end
  // the session.
  const isChecker = role === "checker";
  // Open sidebar
  const handleMenuClick = () => {
    window.dispatchEvent(new Event("toggle-sidebar"));
  };

  // Open QR Scanner
  const handleScanQr = () => {
    setOpenScanner(true);
  };

  // Profile image — same field/fallback pattern already used in Staff.jsx's
  // list view (user.profileImage || LOGO_AVATAR), except the generated
  // avatar's initials are now based on the CURRENT user's own name
  // (falls back to "U" only if no name is available yet) instead of a
  // hardcoded "cl", so the header always shows initials that actually
  // match whoever is logged in.
  const LOGO_AVATAR = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    currentUser?.name || "U"
  )}&background=17a2b8&color=fff&bold=true`;

  const PROFILE_IMAGE_URL = currentUser?.profileImage || LOGO_AVATAR;

  // Logout
  const handleLogout = async () => {
    if (!token) return;

    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Are you sure you want to logout?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Logout",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    // Clear local auth state
    dispatch(clearAuth());

    // Navigate without page refresh
    navigate("/", { replace: true });
  };

  return (
    <>
      <header className="header">
        {/* Hamburger */}
        <button
          type="button"
          className="hamburgerButton"
          onClick={handleMenuClick}
          aria-label="Open sidebar"
        >
          <HiOutlineMenu />
        </button>

        {/* Page Title */}
        <span className="pageTitle">{title}</span>

        <div className="headerRight">
          {showEventSelector && (
            <MuiSelect
              className="headerEventSelect"
              variant="outlined"
              value={selectedEventId}
              onChange={(event) =>
                dispatch(setSelectedEventId(event.target.value))
              }
              displayEmpty
              renderValue={() => {
                if (!selectedEvent) return "No Event";
                return (
                  <Box component="span" className="headerEventValue">
                    <span className="headerEventName">{selectedEvent.title}</span>
                    <Box
                      component="span"
                      className={`headerEventBadge ${selectedEvent.expired ? "expired" : "active"}`}
                    >
                      {selectedEvent.expired ? "Expired" : "Active"}
                    </Box>
                  </Box>
                );
              }}
            >
              {eventOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  <Box component="span" className="headerEventMenuItem">
                    <span className="headerEventName">{option.title}</span>
                    <Box
                      component="span"
                      className={`headerEventBadge ${option.expired ? "expired" : "active"}`}
                    >
                      {option.expired ? "Expired" : "Active"}
                    </Box>
                  </Box>
                </MenuItem>
              ))}
            </MuiSelect>
          )}

          {/* Scan QR */}
          {canScanQr && (
            <button
              type="button"
              className="scanQrButton"
              onClick={handleScanQr}
            >
              <LuScanQrCode />
              <span>Scan QR</span>
            </button>
          )}

          {/* Logout */}
          <button
            type="button"
            className="logoutButton"
            onClick={handleLogout}
            aria-label="Logout"
            title="Logout"
          >
            <HiOutlineLogout />
          </button>

          {/* Profile — display-only for Checker: no click, no /profile nav */}
          <div
            onClick={() => navigate("/profile")}
            className="profileWrap"
            style={isChecker ? { cursor: "default" } : undefined}
            aria-disabled={isChecker || undefined}
          >
            <img
              src={PROFILE_IMAGE_URL}
              alt={currentUser?.name || "User profile"}
              className="profileImage"
            />
          </div>
        </div>
      </header>

      {/* QR Scanner */}
      <QRScannerModal
        isOpen={openScanner}
        onClose={() => setOpenScanner(false)}
      />
    </>
  );
}