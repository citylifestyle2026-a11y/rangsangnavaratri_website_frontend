import "./App.css";
import "./assets/CSS/PageShell.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch } from "react-redux";

import { getProfile } from "./redux/auth/authSlice";
import { updateSiteMeta } from "./utilits/updateSiteMeta";
import useIdleLogout from "./hooks/useIdleLogout";

import ProtectedRoute from "./routes/ProtectedRoute";

import Login from "./Pages/Login";
import DashboardPage from "./Pages/DashboardPage";
import User from "./Pages/User";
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
import ContactList from "./Pages/ContactList";
import EventHistory from "./Pages/EventHistory";
import CompanyCategory from "./Pages/CompanyCategory";
import TopProgressLoader from "./Components/TopProgressLoader";

// Every page of the app now belongs to the same (private) product, so the
// favicon / tab title are set once instead of per route.
function SiteMetaHandler() {
  useEffect(() => {
    updateSiteMeta(true);
  }, []);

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
          {/* Public pages: /login and /r/:token. "/" and the old /home go to login. */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/home" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />

          {/* Public ticket-registration link opened from WhatsApp. */}
          <Route path="/r/:token" element={<PublicRegisterUser />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/user" element={<User />} />
            <Route path="/event" element={<Event />} />
            <Route path="/create-event" element={<CreateEvent />} />
            <Route path="/view-event/:id" element={<ViewEvent />} />
            <Route path="/ticket-type/:eventId" element={<TicketType />} />
            <Route path="/booking" element={<Booking />} />
            <Route path="/view-booking/:id" element={<ViewBooking />} />
            <Route path="/register-users/:id" element={<RegisterUsers />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/contact-list" element={<ContactList />} />
            <Route path="/event-history" element={<EventHistory />} />
            <Route path="/company-categories" element={<CompanyCategory />} />
          </Route>

          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/role" element={<Role />} />
            <Route path="/permission" element={<Permission />} />
          </Route>

          <Route element={<ProtectedRoute permission="Entry Report" />}>
            <Route path="/entry-report" element={<EntryReport />} />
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