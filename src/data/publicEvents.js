import { useEffect, useState } from "react";
import publicApi from "../api/publicApi";

export function ticketPath(eventId, ticketId) {
  return eventId && ticketId
    ? `/public/events/${encodeURIComponent(eventId)}/tickets/${encodeURIComponent(ticketId)}`
    : null;
}

export function usePublicTickets(path) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    publicApi.get(path, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ path, attempt, data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ path, attempt, error: error.response?.status === 404
        ? "This pass is no longer available." : "Could not load ticket information. Please try again." });
    });
    return () => controller.abort();
  }, [path, attempt]);
  const current = result?.path === path && result.attempt === attempt ? result : null;
  return { ...current, loading: Boolean(path && !current), retry: () => setAttempt(value => value + 1) };
}

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
});
const timeFormat = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
});

export function eventSchedule(event) {
  const start = new Date(event.startDateTime);
  const end = new Date(event.endDateTime);
  return {
    date: dateFormat.formatRange(start, end),
    time: [timeFormat.format(start), timeFormat.format(end)].join(" to "),
    venue: [event.venueName, event.address].filter(Boolean).join(", "),
  };
}

export function ticketFeatures(ticket) {
  const dates = ticket.allowDates?.map(value => dateFormat.format(new Date(value)));
  return [
    ticket.allowDayCount > 0 && `${ticket.allowDayCount} entry ${ticket.allowDayCount === 1 ? "day" : "days"}`,
    dates?.length > 0 && `Valid on ${dates.join(", ")}`,
    `${ticket.availableCount} available`,
  ].filter(Boolean);
}
