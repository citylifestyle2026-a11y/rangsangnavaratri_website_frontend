import "./App.css";
import "./assets/CSS/PageShell.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useStore } from "react-redux";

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
import BookingList from "./Pages/BookingList";
import CustomerDocuments from "./Pages/CustomerDocuments";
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
import PublicEventDetails from "./Pages/PublicEventDetails";
import ReservePass from "./Pages/ReservePass";
import PolicyPage from "./Pages/PolicyPage";
import { ACCESS, NO_ACCESS_PATH } from "./utilits/permissions";
import Signup from "./Pages/Signup";
import CustomerLogin from "./Pages/CustomerLogin";
import CustomerForgotPassword from "./Pages/CustomerForgotPassword";
import MyTickets from "./Pages/MyTickets";
import CustomerRoute from "./routes/CustomerRoute";
import CustomerNotifications from "./Pages/CustomerNotifications";
import CustomerNotificationsAdmin from "./Pages/CustomerNotificationsAdmin";
import MyProfile from "./Pages/MyProfile";
import CustomerTicketDetails from "./Pages/CustomerTicketDetails";
import TransferTicket from "./Pages/TransferTicket";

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

  const store = useStore();

  useEffect(() => {
    const sessionChanged = () => store.getState().auth.token !== localStorage.getItem("token");
    const refreshProfile = () => {
      if (sessionChanged()) {
        window.location.reload();
      } else if (store.getState().auth.token) {
        dispatch(getProfile());
      }
    };
    const onStorage = (event) => {
      if (event.storageArea === localStorage && (event.key === "token" || event.key === null) && sessionChanged()) {
        window.location.reload();
      }
    };

    refreshProfile();
    window.addEventListener("focus", refreshProfile);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("focus", refreshProfile);
      window.removeEventListener("storage", onStorage);
    };
  }, [dispatch, store]);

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
          <Route path="/tickets/:eventId/:passId?" element={<PublicEventDetails />} />
          <Route path="/privacy-policy" element={<PolicyPage title="Privacy Policy" topic="how your personal information is handled" />} />
          <Route path="/refund-policy" element={<PolicyPage title="Refund Policy" topic="ticket cancellations and refund eligibility" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/customer/login" element={<CustomerLogin />} />
          <Route path="/customer/forgot-password" element={<CustomerForgotPassword />} />

          {import.meta.env.DEV && <Route path="/test-booking/:eventId/:passId" element={<ReservePass testMode />} />}
          <Route element={<CustomerRoute />}>
            <Route path="/booking/:eventId/:passId" element={<ReservePass />} />
            <Route path="/my-tickets" element={<MyTickets />} />
            <Route path="/notifications" element={<CustomerNotifications />} />
            <Route path="/my-profile" element={<MyProfile />} />
            <Route path="/ticket-details" element={<CustomerTicketDetails />} />
            <Route path="/transfer-ticket/:ticketId" element={<TransferTicket />} />
          </Route>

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
            <Route path="/booking-list" element={<BookingList />} />
            <Route path="/booking-list/:id/documents" element={<CustomerDocuments />} />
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
            <Route path="/customer-notifications" element={<CustomerNotificationsAdmin />} />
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
