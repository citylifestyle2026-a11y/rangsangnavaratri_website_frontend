import React, { useEffect, useMemo, useCallback, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Sidebar from "../Components/Sidebar";
import Header from "../Components/Header";
import DashboardCard from "../Components/DashboardCard";
import { getDashboardSummary } from "../redux/dashboard/dashboardThunk";
import { clearDashboardState } from "../redux/dashboard/dashboardSlice";
import { getAllEvents } from "../redux/event/eventThunk";
import usePermissions from "../hooks/usePermissions";
import { Box, MenuItem, Select as MuiSelect } from "@mui/material";
import '../assets/CSS/DashboardPage.css';

const getEventEndTime = (event) => {
  const endDateTime = event?.endDateTime;
  if (endDateTime instanceof Date) {
    const endTime = endDateTime.getTime();
    return Number.isFinite(endTime) ? endTime : null;
  }
  if (typeof endDateTime !== "string" || !endDateTime.trim()) return null;

  const value = endDateTime.trim();
  const hasTimezoneOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  const endTime = new Date(
    hasTimezoneOffset ? value : `${value}+05:30`
  ).getTime();
  return Number.isFinite(endTime) ? endTime : null;
};

const isEventExpired = (event, now = Date.now()) => {
  const endTime = getEventEndTime(event);
  return endTime !== null && now > endTime;
};

const getEventWindow = (event) => {
  if (event?.isActive !== true) return null;

  const startTime = new Date(event.startDateTime).getTime();
  const endTime = new Date(event.endDateTime).getTime();
  if (
    !Number.isFinite(startTime) ||
    !Number.isFinite(endTime) ||
    endTime <= startTime
  ) {
    return null;
  }

  return { event, startTime, endTime };
};

const getAutomaticEvent = (events, now = Date.now()) => {
  // Event datetimes include an explicit +05:30 offset, so comparing their
  // parsed instants with Date.now() is independent of the browser timezone.
  const eligibleEvents = (events || [])
    .map(getEventWindow)
    .filter((eventWindow) => eventWindow && eventWindow.endTime > now);
  const runningEvents = eligibleEvents.filter(
    ({ startTime }) => startTime <= now
  );

  if (runningEvents.length === 1) return runningEvents[0].event;
  if (runningEvents.length > 1) return null;

  const upcomingEvents = eligibleEvents
    .filter(({ startTime }) => startTime > now)
    .sort((a, b) => a.startTime - b.startTime);

  if (
    upcomingEvents.length === 0 ||
    (upcomingEvents.length > 1 &&
      upcomingEvents[0].startTime === upcomingEvents[1].startTime)
  ) {
    return null;
  }

  return upcomingEvents[0].event;
};

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { can } = usePermissions();
  const canReadEvents = can("read event");
  const { dashboardData, loading, error } = useSelector((state) => state.dashboard);
  // Every non-deleted event (active AND inactive/expired) — same source
  // Booking.jsx already uses for its own Event filter — powers the
  // dashboard's own Event selector below.
  const { events, error: eventsError } = useSelector((state) => state.event);

  // An empty ID means no event is currently eligible for automatic selection.
  const [selectedEventId, setSelectedEventId] = useState("");
  const isManualSelection = useRef(false);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const [eventsReloadKey, setEventsReloadKey] = useState(0);
  const [eventClockVersion, setEventClockVersion] = useState(0);
  const [eventLabelNow, setEventLabelNow] = useState(0);

  useEffect(() => {
    if (!canReadEvents) return;
    let active = true;
    dispatch(getAllEvents({ page: 1, limit: 1000, search: "" })).then(() => {
      if (active) setEventsLoaded(true);
    });

    return () => {
      active = false;
    };
  }, [dispatch, canReadEvents, eventsReloadKey]);

  useEffect(() => {
    if (!canReadEvents || !eventsLoaded || eventsError) return;

    if (isManualSelection.current) {
      const manualEventStillAvailable = (events || []).some(
        (event) =>
          event._id === selectedEventId &&
          (event.isActive === true || isEventExpired(event))
      );
      if (manualEventStillAvailable) return;
      isManualSelection.current = false;
    }

    const automaticEvent = getAutomaticEvent(events);
    const nextEventId = automaticEvent?._id || "";
    setSelectedEventId((currentEventId) =>
      currentEventId === nextEventId ? currentEventId : nextEventId
    );
  }, [
    canReadEvents,
    events,
    eventsError,
    eventsLoaded,
    eventClockVersion,
    selectedEventId,
  ]);

  // Applies immediately on selection — no separate "Search"/"Apply"
  // step needed to see the chosen event's dashboard data.
  useEffect(() => {
    if (canReadEvents && !eventsLoaded) return;

    dispatch(clearDashboardState());
    if (canReadEvents && (eventsError || !selectedEventId)) return;

    dispatch(getDashboardSummary(selectedEventId || undefined));
  }, [dispatch, selectedEventId, canReadEvents, eventsLoaded, eventsError]);

  useEffect(() => {
    return () => {
      dispatch(clearDashboardState());
    };
  }, [dispatch]);

  const handleRetry = useCallback(() => {
    dispatch(clearDashboardState());
    if (canReadEvents && eventsError) {
      setEventsLoaded(false);
      isManualSelection.current = false;
      setEventsReloadKey((key) => key + 1);
      return;
    }
    dispatch(getDashboardSummary(selectedEventId || undefined));
  }, [dispatch, selectedEventId, canReadEvents, eventsError]);

  // Keep active events and expired events in the selector; expiry is
  // determined from endDateTime, not the event's active status.
  const eventOptions = useMemo(
    () => {
      return (events || [])
        .map((event) => ({
          event,
          expired: isEventExpired(event, eventLabelNow),
        }))
        .filter(({ event, expired }) => event.isActive === true || expired)
        .map(({ event, expired }) => ({
          value: event._id,
          title: event.title,
          expired,
        }));
    },
    [events, eventLabelNow]
  );

  const activeEvent = dashboardData?.activeEvent;

  // Update dropdown labels as event end times pass, independently of
  // automatic/manual event selection.
  useEffect(() => {
    if (!canReadEvents || !eventsLoaded || eventsError) return;

    let timerId;
    const refreshExpiredLabels = () => {
      if (timerId) window.clearTimeout(timerId);

      const now = Date.now();
      setEventLabelNow(now);
      const nextEndTime = (events || [])
        .map(getEventEndTime)
        .filter((endTime) => endTime !== null && endTime > now)
        .reduce((nearest, endTime) => Math.min(nearest, endTime), Infinity);
      if (!Number.isFinite(nextEndTime)) return;

      const MAX_TIMEOUT_MS = 2147483647;
      timerId = window.setTimeout(
        refreshExpiredLabels,
        Math.min(Math.max(0, nextEndTime - now) + 25, MAX_TIMEOUT_MS)
      );
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshExpiredLabels();
      }
    };
    refreshExpiredLabels();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);

    return () => {
      if (timerId) window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleVisibilityChange);
    };
  }, [canReadEvents, events, eventsError, eventsLoaded]);

  // Re-evaluate the automatic event at each event start/end boundary.
  // A manually selected event remains selected until it expires.
  useEffect(() => {
    if (!canReadEvents || !eventsLoaded || eventsError) return;

    const now = Date.now();
    let nextBoundary = Infinity;

    if (isManualSelection.current) {
      const selectedEvent = (events || []).find(
        (event) => event._id === selectedEventId
      );
      const selectedWindow = getEventWindow(selectedEvent);
      if (selectedWindow && selectedWindow.endTime > now) {
        nextBoundary = selectedWindow.endTime;
      }
    } else {
      (events || []).forEach((event) => {
        const eventWindow = getEventWindow(event);
        if (!eventWindow) return;
        if (eventWindow.startTime > now) {
          nextBoundary = Math.min(nextBoundary, eventWindow.startTime);
        }
        if (eventWindow.endTime > now) {
          nextBoundary = Math.min(nextBoundary, eventWindow.endTime);
        }
      });
    }

    if (!Number.isFinite(nextBoundary)) return;

    let hasRechecked = false;
    const recheck = () => {
      if (hasRechecked) return;
      hasRechecked = true;
      if (isManualSelection.current && Date.now() >= nextBoundary) {
        isManualSelection.current = false;
      }
      setEventClockVersion((version) => version + 1);
    };

    const MAX_TIMEOUT_MS = 2147483647;
    const timerId = window.setTimeout(
      recheck,
      Math.min(Math.max(0, nextBoundary - now) + 25, MAX_TIMEOUT_MS)
    );
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && Date.now() >= nextBoundary) {
        recheck();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);

    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleVisibilityChange);
    };
  }, [
    canReadEvents,
    events,
    eventsError,
    eventsLoaded,
    eventClockVersion,
    selectedEventId,
  ]);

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

  const dashboardError = error || (canReadEvents && eventsLoaded ? eventsError : null);
  const showSkeleton = (loading && !dashboardData) || (canReadEvents && !eventsLoaded);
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

            {canReadEvents && (
              <div className="dashboardPage-eventSelectWrap">
                <span className="dashboardPage-eventSelectLabel">Event</span>
                <MuiSelect
                  className="dashboardPage-eventSelect"
                  variant="outlined"
                  value={selectedEventId}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedEventId(e.target.value);
                      isManualSelection.current = true;
                    } else {
                      isManualSelection.current = false;
                    }
                    setEventClockVersion((version) => version + 1);
                  }}
                  displayEmpty
                  renderValue={(value) => {
                    const selectedEvent = eventOptions.find(
                      (option) => option.value === value
                    );
                    if (!selectedEvent) return "No Active Event";

                    return (
                      <>
                        {selectedEvent.title}
                        {selectedEvent.expired && (
                          <Box
                            component="span"
                            sx={{ color: "error.main", fontWeight: 600 }}
                          >
                            {" "}(Expired)
                          </Box>
                        )}
                      </>
                    );
                  }}
                >
                  <MenuItem value="">No Active Event</MenuItem>
                  {eventOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.title}
                      {option.expired && (
                        <Box
                          component="span"
                          sx={{ color: "error.main", fontWeight: 600 }}
                        >
                          {" "}(Expired)
                        </Box>
                      )}
                    </MenuItem>
                  ))}
                </MuiSelect>
              </div>
            )}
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
