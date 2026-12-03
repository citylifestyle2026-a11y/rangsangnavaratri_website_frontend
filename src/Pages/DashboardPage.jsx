import React, { useEffect, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import Sidebar from "../Components/Sidebar";
import Header from "../Components/Header";
import DashboardCard from "../Components/DashboardCard";
import { getDashboardSummary } from "../redux/dashboard/dashboardThunk";
import { clearDashboardState } from "../redux/dashboard/dashboardSlice";
import usePermissions from "../hooks/usePermissions";
import '../assets/CSS/DashboardPage.css';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { can } = usePermissions();
  const canReadEvents = can("read event");
  const { dashboardData, loading, error } = useSelector((state) => state.dashboard);
  const { selectedEventId, loading: eventsLoading, error: eventsError } =
    useSelector((state) => state.event);

  useEffect(() => {
    dispatch(clearDashboardState());
    if (!canReadEvents || eventsLoading || !selectedEventId) return;
    dispatch(getDashboardSummary(selectedEventId));
  }, [dispatch, selectedEventId, canReadEvents, eventsLoading]);

  useEffect(() => {
    return () => {
      dispatch(clearDashboardState());
    };
  }, [dispatch]);

  const handleRetry = useCallback(() => {
    dispatch(clearDashboardState());
    if (canReadEvents && selectedEventId) {
      dispatch(getDashboardSummary(selectedEventId));
    }
  }, [dispatch, selectedEventId, canReadEvents]);

  const activeEvent = dashboardData?.activeEvent;

  // The overall stat counts from dashboard.service.js's
  // getDashboardCounts(). Each is a single number — the backend doesn't
  // return a date-wise or ticket-wise breakdown for these, so every
  // card here renders as amount-only (hideBody: true). `infoText` is the
  // plain-language explanation shown when the card's "i" button is
  // hovered, so anyone reading the dashboard knows what each number is.
  const statCards = useMemo(
    () => [
      {
        key: "totalBookings",
        title: "Total Bookings",
        amountValue: String(dashboardData?.totalBookings ?? 0),
        amountLabel: "Total Bookings",
        hideBody: true,
        infoText:
          "Total number of tickets booked for this event (sum of the quantity of every booking). Deleted bookings are not counted.",
      },
      {
        key: "registeredTickets",
        title: "Registered Tickets",
        amountValue: String(dashboardData?.registeredTickets ?? 0),
        amountLabel: "Registered Tickets",
        hideBody: true,
        infoText:
          "Tickets whose attendee has completed registration (name and details filled in), so a QR pass has been issued.",
      },
      {
        key: "pendingRegistrations",
        title: "Pending Registrations",
        amountValue: String(dashboardData?.pendingRegistrations ?? 0),
        amountLabel: "Pending Registrations",
        hideBody: true,
        infoText:
          "Tickets that are booked but whose attendee has not completed registration yet.",
      },
      {
        key: "scannedEntries",
        title: "Scanned Entries",
        amountValue: String(dashboardData?.scannedEntries ?? 0),
        amountLabel: "Scanned Entries",
        hideBody: true,
        infoText:
          "Tickets already scanned at the entry gate — people who actually came to the event.",
      },
    ],
    [dashboardData]
  );

  // Registered but never scanned: e.g. 2 tickets registered and only 1
  // scanned means 1 person registered but did not come to the event.
  // Counted directly by the backend (registeredNotScanned), not as
  // registeredTickets - scannedEntries.
  const notScannedCard = useMemo(
    () => ({
      key: "registeredNotScanned",
      title: "Registered but Not Scanned",
      amountValue: String(dashboardData?.registeredNotScanned ?? 0),
      amountLabel: "Registered but Not Scanned",
      hideBody: true,
      infoText:
        "Tickets that are registered but have not been scanned at entry — these people registered but did not attend the event. Cancelled tickets are not counted.",
    }),
    [dashboardData]
  );

  // ---------- helpers for the new layout ----------
  const money = (n) => `Rs. ${Number(n || 0).toLocaleString("en-IN")}`;
  const fmtDate = (d) =>
    new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const todayRows = useMemo(
    () =>
      (dashboardData?.todayPassBookingCounts || []).map((r) => ({
        label: r.ticketName,
        value: String(r.qty),
        value2: money(r.amount),
      })),
    [dashboardData]
  );

  const passRows = useMemo(
    () =>
      (dashboardData?.passBookingCounts || []).map((r) => ({
        label: r.ticketName,
        value: String(r.qty),
        value2: money(r.amount),
      })),
    [dashboardData]
  );

  // Date-wise rows: "Total Booking" uses ticket allowDates, "Booking
  // Counts" uses the day each booking was created.
  const totalBookingRows = useMemo(
    () =>
      (dashboardData?.totalBookingDetails || []).map((r) => ({
        label: fmtDate(r.date),
        value: String(r.count),
      })),
    [dashboardData]
  );

  const bookingCountRows = useMemo(
    () =>
      (dashboardData?.bookingCounts || []).map((r) => ({
        label: fmtDate(r.date),
        value: String(r.count),
      })),
    [dashboardData]
  );

  // Optional — only shown with data once the backend sends them.
  const crewRows = useMemo(
    () =>
      (dashboardData?.crewCounts || []).map((r) => ({
        label: fmtDate(r.date),
        value: String(r.count),
      })),
    [dashboardData]
  );

  const bookingIncome = dashboardData?.bookingIncome ?? 0;
  const otherIncome = dashboardData?.income ?? dashboardData?.totalIncome ?? 0;
  const totalExpense = dashboardData?.expense ?? dashboardData?.totalExpense ?? 0;
  const balance = otherIncome + bookingIncome - totalExpense;

  const dashboardError = error || (canReadEvents ? eventsError : null);
  const showSkeleton =
    (loading && !dashboardData) ||
    (canReadEvents && (eventsLoading || !selectedEventId));
  const showBody = !showSkeleton && !(dashboardError && !dashboardData);

  return (
    <div className="dashboardPage appPage">
      <Sidebar />

      <div className="mainArea appMain">
        <Header />

        <div className="content appContent">
          <div className="dashboardPage-topRow">
            <div>
              <h1 className="pageDashboardTitle appPageTitle">Dashboard</h1>
              <p className="pageSubtitle" style={{ margin: 0 }}>Dashboard</p>
            </div>

          </div>

          {/* Red event banner */}
          <div className="banner">
            {activeEvent?.title || (showSkeleton ? "Loading…" : "No Active Event")}
          </div>

          <div className="dashboardPage-body">
            {dashboardError && (
              <div className="dashboardErrorBar">
                <span className="dashboardError">{dashboardError}</span>
                <button type="button" className="dashboardRetryBtn" onClick={handleRetry}>
                  Retry
                </button>
              </div>
            )}

            {showSkeleton && (
              <div className="dashCols">
                <div className="dashCol">
                  <DashboardCardSkeleton />
                  <DashboardCardSkeleton />
                </div>
                <div className="dashCol">
                  <DashboardCardSkeleton />
                  <DashboardCardSkeleton />
                </div>
              </div>
            )}

            {showBody && (
              <>
                <div className="statGrid statGrid--top">
                  {[...statCards, notScannedCard].map((card) => (
                    <DashboardCard
                      key={card.key}
                      compact
                      title={card.title}
                      amountValue={card.amountValue}
                      amountLabel={card.amountLabel}
                      hideBody={card.hideBody}
                      infoText={card.infoText}
                    />
                  ))}
                </div>

                <div className="dashCols">
                  {/* LEFT column */}
                  <div className="dashCol">
                    <DashboardCard
                      title="Today Booking"
                      columns={["Date", "QTY"]}
                      rows={
                        dashboardData?.todayBooking
                          ? [{ label: fmtDate(new Date().toISOString()), value: String(dashboardData.todayBooking) }]
                          : []
                      }
                      emptyText={dashboardData?.todayBooking ? undefined : "No Bookings Available"}
                    />

                    <DashboardCard
                      title="Total Booking"
                      amountValue={Number(dashboardData?.totalBooking || 0).toLocaleString("en-IN")}
                      amountLabel="Total Booking"
                      columns={["Date", "QTY"]}
                      rows={totalBookingRows}
                      emptyText={totalBookingRows.length ? undefined : "No Bookings Available"}
                    />

                    <DashboardCard
                      title="Crew Counts"
                      columns={["Date", "Counts"]}
                      rows={crewRows}
                      emptyText={crewRows.length ? undefined : "No Crew Available"}
                    />

                    <DashboardCard
                      title="Balance"
                      amountValue={money(balance)}
                      amountLabel="Balance"
                      columns={["Description", "Amount"]}
                      rows={[
                        { label: "Income", value: money(otherIncome) },
                        { label: "Booking Income", value: money(bookingIncome) },
                        { label: "Expense", value: money(totalExpense) },
                      ]}
                    />
                  </div>

                  {/* RIGHT column */}
                  <div className="dashCol">
                    <DashboardCard
                      title="Today Pass Booking"
                      amountValue={String(dashboardData?.todayPassBooking || 0)}
                      amountLabel="Today Pass Booking"
                      secondaryAmountValue={money(dashboardData?.todayPassAmount)}
                      secondaryAmountLabel="Total Amount"
                      columns={["Date", "QTY", "Amount"]}
                      rows={todayRows}
                      emptyText={todayRows.length ? undefined : "No Bookings Available"}
                    />

                    <DashboardCard
                      title="Total Pass Booking"
                      amountValue={Number(dashboardData?.totalPassBooking || 0).toLocaleString("en-IN")}
                      amountLabel="Total Pass Booking"
                      secondaryAmountValue={money(dashboardData?.totalPassAmount)}
                      secondaryAmountLabel="Total Amount"
                      columns={["Date", "QTY", "Amount"]}
                      rows={passRows}
                      emptyText={passRows.length ? undefined : "No Bookings Available"}
                    />

                    <DashboardCard
                      title="Booking Counts"
                      columns={["Date", "Counts"]}
                      rows={bookingCountRows}
                      emptyText={bookingCountRows.length ? undefined : "No Bookings Available"}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardCardSkeleton() {
  return (
    <div className="card cardSkeleton">
      <div className="skeletonBlock skeletonAmount" />
      <div className="skeletonBlock skeletonRowHeader" />
      <div className="skeletonBlock skeletonRow" />
      <div className="skeletonBlock skeletonRow" />
    </div>
  );
}
