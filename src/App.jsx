import "./App.css";
import "./assets/CSS/PageShell.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch } from "react-redux";

import { getProfile } from "./redux/auth/authSlice";
import { updateSiteMeta } from "./utilits/updateSiteMeta";
import useIdleLogout from "./hooks/useIdleLogout";

import ProtectedRoute from "./routes/ProtectedRoute";

import Login from "./Pages/Login";
import DashboardPage from "./Pages/DashboardPage";
import Staff from "./Pages/Staff";
import Role from "./Pages/Role";
import Permission from "./Pages/Permission";
import Event from "./Pages/Event";
import Booking from "./Pages/Booking";
import ViewBooking from "./Pages/ViewBooking";
import RegisterUsers from "./Components/RegisterUsers";
import PublicRegisterUser from "./Components/PublicRegisterUser";
import EntryReport from "./Pages/EntryReport";
import CreateEvent from "./Pages/CreateEvent";
import ViewEvent from "./Pages/ViewEvent";
import TicketType from "./Components/TicketType";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Profile from "./Pages/Profile";
import Admin from "./Pages/Admin";
import Expense from "./Pages/Expense";
import Income from "./Pages/Income";
import TopProgressLoader from "./Components/TopProgressLoader";
import NoAccess from "./Pages/NoAccess";
import Crew from "./Pages/Crew";
import CrewCategory from "./Pages/CrewCategory";
import Home from "./Pages/Home";
import { ACCESS, NO_ACCESS_PATH } from "./utilits/permissions";

// Sets the browser tab title ("Crew Members | Shubh Avsar") and the favicon,
// and updates the title on every page change.
function SiteMetaHandler() {
  const { pathname } = useLocation();

  useEffect(() => {
    updateSiteMeta(pathname);
  }, [pathname]);

  return null;
}

// Logs the person out after 20 minutes without any activity (see
// hooks/useIdleLogout.js). Lives inside <BrowserRouter> because it navigates.
function IdleLogoutHandler() {
  useIdleLogout();
  return null;
}

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    // Only /login and /r/:token are public. Every other page needs the
    // logged-in person's profile, so load it whenever a token exists.
    if (localStorage.getItem("token")) {
      dispatch(getProfile());
    }

    const refreshProfile = () => {
      if (localStorage.getItem("token")) {
        dispatch(getProfile());
      }
    };

    window.addEventListener("focus", refreshProfile);
    return () => window.removeEventListener("focus", refreshProfile);
  }, [dispatch]);

  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
      />

      <BrowserRouter>
        <SiteMetaHandler />
        <IdleLogoutHandler />

        <TopProgressLoader />

        <Routes>
          {/* Public pages: /home, /login, and /r/:token. The root remains login. */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<Login />} />

          {/* Public ticket-registration link opened from WhatsApp. */}
          <Route path="/r/:token" element={<PublicRegisterUser />} />

          {/* Any logged-in person. */}
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path={NO_ACCESS_PATH} element={<NoAccess />} />
          </Route>

          {/* Every page below is only reachable with the matching
              permission from the person's Role (see ACCESS in
              utilits/permissions.js). Admin always has access. */}
          <Route element={<ProtectedRoute {...ACCESS.dashboard} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.user} />}>
            <Route path="/staff" element={<Staff />} />
          </Route>

          <Route path="/user" element={<Navigate to="/staff" replace />} />

          <Route element={<ProtectedRoute {...ACCESS.role} />}>
            <Route path="/role" element={<Role />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.permission} />}>
            <Route path="/permission" element={<Permission />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.event} />}>
            <Route path="/event" element={<Event />} />
            <Route path="/view-event/:id" element={<ViewEvent />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.ticketType} />}>
            <Route path="/ticket-management" element={<TicketType />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.eventForm} />}>
            <Route path="/create-event" element={<CreateEvent />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.ticketType} />}>
            <Route path="/ticket-type/:eventId" element={<TicketType />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.booking} />}>
            <Route path="/booking" element={<Booking />} />
            <Route path="/view-booking/:id" element={<ViewBooking />} />
            <Route path="/register-users/:id" element={<RegisterUsers />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.crew} />}>
            <Route path="/crew" element={<Crew />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.crewCategory} />}>
            <Route path="/crew-categories" element={<CrewCategory />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.entryReport} />}>
            <Route path="/entry-report" element={<EntryReport />} />
          </Route>

          {/* No matching permission exists for these -> Admin only. */}
          <Route element={<ProtectedRoute {...ACCESS.admin} />}>
            <Route path="/admin" element={<Admin />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.income} />}>
            <Route path="/income" element={<Income />} />
          </Route>

          <Route element={<ProtectedRoute {...ACCESS.expense} />}>
            <Route path="/expense" element={<Expense />} />
          </Route>

          {/* Any removed / unknown address (old marketing pages, typos)
              lands on the login page. */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
