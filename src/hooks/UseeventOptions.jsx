import { useEffect, useState } from "react";
import { getAllEventsApi } from "../services/eventService";
import { getApiErrorMessage } from "../utilits/apiError";

// Local event options for forms and filters. Oldest event first (by event date).
//
// Uses the events API directly instead of the shared `state.event` slice,
// so consumers do not overwrite the Event page's list.
export default function useEventOptions() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await getAllEventsApi({ page: 1, limit: 1000 });
        const list = (res?.data || [])
          .slice()
          .sort(
            (a, b) =>
              new Date(a.startDateTime || 0) - new Date(b.startDateTime || 0)
          );
        if (!cancelled) setEvents(list);
      } catch (requestError) {
        if (!cancelled) {
          setEvents([]);
          setError(getApiErrorMessage(requestError, "Failed to load Events."));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { events, loading, error };
}