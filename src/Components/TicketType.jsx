import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import "../assets/CSS/TicketType.css";
import { deleteTicketType, getAllTicketTypes } from "../redux/ticketType/ticketTypeThunk";
import CreateTicketTypeModal from "./CreateTicketTypeModal";
import { FaChevronLeft, FaChevronRight, FaChevronDown, FaSearch, FaSort } from "react-icons/fa";
import Swal from "sweetalert2";
import { clearTicketTypeState } from "../redux/ticketType/ticketTypeSlice";
import usePermissions from "../hooks/usePermissions";
import { getTicketTypeEventsApi } from "../services/ticketTypeService";
import { getApiErrorMessage } from "../utilits/apiError";

const LAST_TICKET_EVENT_KEY = "lastTicketTypeEventId";

const getSafeEventReturnPath = (path) => {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) {
    return "/event";
  }

  const pathname = path.split(/[?#]/, 1)[0];
  return pathname === "/event" || /^\/view-event\/[^/]+$/.test(pathname)
    ? path
    : "/event";
};

const getNewestActiveTicketEvent = (events) => {
  const activeEvents = events.filter((event) => event.isActive === true);
  if (activeEvents.length === 1) return activeEvents[0];
  if (activeEvents.length === 0) return null;

  const eventsByStartDate = activeEvents
    .map((event) => ({
      event,
      startTime: new Date(event.startDateTime).getTime(),
    }))
    .filter(({ startTime }) => Number.isFinite(startTime))
    .sort((a, b) => b.startTime - a.startTime);

  if (
    eventsByStartDate.length !== activeEvents.length ||
    eventsByStartDate[0].startTime === eventsByStartDate[1].startTime
  ) {
    return null;
  }

  return eventsByStartDate[0].event;
};

// Shown in place of the table rows when there is no ticket type data to
// display (rows.length === 0) — see the "No ticket types found" branch
// below.
const TicketTypeEmptyIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 460 512"
    width="120"
    className="ticketType__emptyIcon"
  >
    <path d="M220.6 130.3l-67.2 28.2V43.2L98.7 233.5l54.7-24.2v130.3l67.2-209.3zm-83.2-96.7l-1.3 4.7-15.2 52.9C80.6 106.7 52 145.8 52 191.5c0 52.3 34.3 95.9 83.4 105.5v53.6C57.5 340.1 0 272.4 0 191.6c0-80.5 59.8-147.2 137.4-158zm311.4 447.2c-11.2 11.2-23.1 12.3-28.6 10.5-5.4-1.8-27.1-19.9-60.4-44.4-33.3-24.6-33.6-35.7-43-56.7-9.4-20.9-30.4-42.6-57.5-52.4l-9.7-14.7c-24.7 16.9-53 26.9-81.3 28.7l2.1-6.6 15.9-49.5c46.5-11.9 80.9-54 80.9-104.2 0-54.5-38.4-102.1-96-107.1V32.3C254.4 37.4 320 106.8 320 191.6c0 33.6-11.2 64.7-29 90.4l14.6 9.6c9.8 27.1 31.5 48 52.4 57.4s32.2 9.7 56.8 43c24.6 33.2 42.7 54.9 44.5 60.3s.7 17.3-10.5 28.5zm-9.9-17.9c0-4.4-3.6-8-8-8s-8 3.6-8 8 3.6 8 8 8 8-3.6 8-8z" />
  </svg>
);

const TicketType = () => {
  const dispatch = useDispatch();
  // What this person's role allows on this page (Admin: everything).
  const { can } = usePermissions();
  const canCreate = can("create ticketType");
  const canUpdate = can("update ticketType");
  const canDelete = can("delete ticketType");
  const { eventId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const eventName = location.state?.eventName || "";
  const backPath = getSafeEventReturnPath(location.state?.from);
  const [ticketEvents, setTicketEvents] = useState([]);
  const [ticketEventsLoading, setTicketEventsLoading] = useState(true);
  const [ticketEventsError, setTicketEventsError] = useState(null);

  useEffect(() => {
    let active = true;
    getTicketTypeEventsApi()
      .then((response) => {
        if (!Array.isArray(response.events)) {
          throw new Error("The server returned an invalid ticket event list.");
        }
        if (active) setTicketEvents(response.events);
      })
      .catch((error) => {
        if (active) {
          setTicketEventsError(
            getApiErrorMessage(error, "Failed to load events for ticket management.")
          );
        }
      })
      .finally(() => {
        if (active) setTicketEventsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm);
      setCurrentPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);
  // ================= REDUX STATE (GET) =================
  const {
    ticketTypes,
    total,
    totalPages,
    loading,
    error,
  } = useSelector((state) => state.ticketType);
  const [openActionId, setOpenActionId] = useState(null);

  // Close the open Action menu when the person clicks anywhere outside it
  // (same behaviour as the other list pages, e.g. Event History).
  const actionMenuRef = useRef(null);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target)) {
        setOpenActionId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedTicketType, setSelectedTicketType] = useState(null);

  // ================= EVENT DETAILS (for Allow Dates range restriction) =================
  // Ticket Type only had eventId/eventName before; the modal's calendar needs the
  // Event's actual startDateTime/endDateTime, fetched via the existing getEventById.
  const eventDetails = ticketEvents.find((event) => event._id === eventId);
  const eventDetailsLoading = ticketEventsLoading;
  const lastTicketEventId = sessionStorage.getItem(LAST_TICKET_EVENT_KEY);
  const lastTicketEvent = ticketEvents.find((event) => event._id === lastTicketEventId);
  const defaultTicketEvent =
    lastTicketEvent ||
    getNewestActiveTicketEvent(ticketEvents) ||
    (ticketEvents.length === 1 ? ticketEvents[0] : null);

  // state.event.event is shared app-wide; guard against a stale, different
  // event's data still being in the store while this one is loading.
  const isCurrentEventLoaded =
    eventDetails && (eventDetails._id === eventId || eventDetails.id === eventId);
  // Heading text: the name passed from the Event list, or the loaded event's title
  const eventTitle = eventName || (isCurrentEventLoaded ? eventDetails.title : "") || "";
  const eventStartDate = isCurrentEventLoaded ? eventDetails.startDateTime : null;
  const eventEndDate = isCurrentEventLoaded ? eventDetails.endDateTime : null;

  useEffect(() => {
    if (!eventId) {
      if (ticketEventsLoading || ticketEventsError || !defaultTicketEvent?._id) return;

      navigate(`/ticket-type/${defaultTicketEvent._id}`, {
        replace: true,
        state: { eventName: defaultTicketEvent.title },
      });
      return;
    }

    if (isCurrentEventLoaded) {
      sessionStorage.setItem(LAST_TICKET_EVENT_KEY, eventDetails._id);
    }
  }, [
    defaultTicketEvent,
    eventDetails,
    eventId,
    isCurrentEventLoaded,
    navigate,
    ticketEventsError,
    ticketEventsLoading,
  ]);

  // ================= FETCH ON PAGE LOAD =================
  useEffect(() => {
    if (!eventId) return;
    dispatch(
      getAllTicketTypes({
        eventId,
        page: currentPage,
        limit: rowsPerPage,
        search,
      })
    );
  }, [dispatch, eventId, currentPage, rowsPerPage, search]);
  // paginaion logic
  const pageNumbers = [];

  for (let i = 1; i <= totalPages; i++) {
    pageNumbers.push(i);
  }

  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(currentPage * rowsPerPage, total);

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const toggleAction = (id) => {
    setOpenActionId((prev) => (prev === id ? null : id));
  };

  // The backend already filters by `search` server-side (see
  // ticketType.service.js). Re-filtering here client-side was redundant
  // and could hide results the backend legitimately returned (e.g. if the
  // backend search ever matches more than just ticketName). Render the
  // server-provided list directly.
  const rows = ticketTypes || [];

  const openCreateModal = () => {
    if (!canCreate) return;
    setOpenActionId(null);
    setIsEditMode(false);
    setSelectedTicketType(null);
    setIsModalOpen(true);
  };

  const openEditModal = (ticket) => {
    if (!canUpdate) return;
    setIsEditMode(true);
    setSelectedTicketType(ticket);
    setIsModalOpen(true);
    setOpenActionId(null);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedTicketType(null);
  };

  // delete modal
  const handleDelete = async (ticket) => {
    if (!canDelete) return;
    const result = await Swal.fire({
      title: "Are you sure?",
      text: `You want to delete "${ticket.ticketName}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#d33",
      cancelButtonColor: "#6c757d",
    });

    if (!result.isConfirmed) return;

    try {
      await dispatch(deleteTicketType(ticket._id)).unwrap();

      dispatch(
        getAllTicketTypes({
          eventId,
          page: currentPage,
          limit: rowsPerPage,
          search,
        })
      );

      dispatch(clearTicketTypeState());
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error || "Failed to delete ticket type.",
      });
    }
  };

  if (!eventId) {
    if (ticketEventsLoading || defaultTicketEvent) {
      return (
        <div className="ticketType__layout">
          <Sidebar />
          <div className="ticketType__main">
            <Header title="Ticket Type" />
            <div className="ticketType__page">
              <p role="status">
                {ticketEventsLoading ? "Loading events..." : "Opening ticket types..."}
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="ticketType__layout">
        <Sidebar />
        <div className="ticketType__main">
          <Header title="Ticket Management" />
          <div className="ticketType__page">
            <div className="ticketType__topRow">
              <div className="ticketType__titleBlock">
                <h1 className="ticketType__title">Ticket Management</h1>
                <p className="ticketType__eventHelp">
                  Select an event to view and manage its ticket types.
                </p>
              </div>
            </div>

            {ticketEventsLoading && <p>Loading events...</p>}
            {!ticketEventsLoading && ticketEventsError && (
              <p className="ticketType__eventError" role="alert">{ticketEventsError}</p>
            )}
            {!ticketEventsLoading && !ticketEventsError && ticketEvents.length === 0 && (
              <p>No events are available for ticket management.</p>
            )}
            {!ticketEventsLoading && !ticketEventsError && ticketEvents.length > 0 && (
              <div className="ticketType__eventGrid">
                {ticketEvents.map((event) => (
                  <Link
                    key={event._id}
                    to={`/ticket-type/${event._id}`}
                    state={{ eventName: event.title }}
                    className="ticketType__eventCard"
                  >
                    <strong>{event.title}</strong>
                    <span>Manage ticket types</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ticketType__layout">
      <Sidebar />
      <div className="ticketType__main">
        <Header title="Ticket Type" />

        <div className="ticketType__page">
          <div className="ticketType__topRow">
            <div className="ticketType__titleBlock">
              <h1 className="ticketType__title">
                Ticket Type{eventTitle ? ` (${eventTitle})` : ""}
              </h1>
              <div className="ticketType__breadcrumb">
                <Link to="/dashboard">Dashboard</Link>
                <span className="ticketType__breadcrumbSep">-</span>
                <span className="ticketType__breadcrumbActive">Ticket Type</span>
              </div>
            </div>

            {canCreate && (
              <button
                type="button"
                className="ticketType__createBtn"
                onClick={openCreateModal}
              >
                <span className="ticketType__createBtnIcon">+</span>
                Create Ticket Type
              </button>
            )}
          </div>

          <Link to={backPath} className="ticketType__backLink">
            <span className="ticketType__backArrow">&#8592;</span> Back Page
          </Link>

          <div className="eventList__card">
            <div className="eventList__toolbar">
              <div>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="eventList__pageSizeSelect"
                >
                  <option value="5">5</option>
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
              </div>

              <div className="eventList__searchBox">
                <span className="eventList__searchIcon"><FaSearch /></span>
                <input
                  type="search"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="eventList__searchInput"
                />
              </div>
            </div>

            <div className="ticketType__tableWrapper">
              <table className="ticketType__table">
                <colgroup>
                  <col className="ticketType__colIndex" />
                  <col className="ticketType__colName" />
                  <col className="ticketType__colDayCount" />
                  <col className="ticketType__colAmount" />
                  <col className="ticketType__colDate" />
                  <col className="ticketType__colAvailable" />
                  <col className="ticketType__colCreated" />
                  <col className="ticketType__colAction" />
                </colgroup>
                <thead>
                  <tr>
                    <th className="ticketType__th">#</th>
                    <th className="ticketType__th"> <span className="eventList__sortIcon"><FaSort /></span>Ticket Name</th>
                    <th className="ticketType__th"> <span className="eventList__sortIcon"><FaSort /></span>Allow Day Count</th>
                    <th className="ticketType__th"> <span className="eventList__sortIcon"><FaSort /></span>Amount</th>
                    <th className="ticketType__th"> <span className="eventList__sortIcon"><FaSort /></span>Allow Date</th>
                    <th className="ticketType__th"> <span className="eventList__sortIcon"><FaSort /></span>Available Count</th>
                    <th className="ticketType__th"> <span className="eventList__sortIcon"><FaSort /></span>Created On</th>
                    <th className="ticketType__th ticketType__thAction">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td className="ticketType__td ticketType__emptyRow" colSpan={8}>
                        Loading ticket types...
                      </td>
                    </tr>
                  )}

                  {!loading && error && (
                    <tr>
                      <td className="ticketType__td ticketType__emptyRow" colSpan={8}>
                        {error}
                      </td>
                    </tr>
                  )}

                  {!loading && !error && rows.map((ticket, index) => (
                    <tr key={ticket._id} className="ticketType__tr">
                      <td className="ticketType__td">{index + 1}</td>
                      <td className="ticketType__td ticketType__tdName">
                        {ticket.ticketName}
                      </td>
                      <td className="ticketType__td">
                        {ticket.allowDayCount}
                      </td>
                      <td className="ticketType__td">{ticket.amount}</td>
                      <td className="ticketType__td ticketType__tdDate">
                        {Array.isArray(ticket.allowDates) && ticket.allowDates.length > 0
                          ? ticket.allowDates
                            .map((date) => new Date(date).toLocaleDateString("en-GB").replace(/\//g, "-"))
                            .join(", ")
                          : "-"}
                      </td>
                      <td className="ticketType__td">
                        {ticket.availableCount}
                      </td>
                      <td className="ticketType__td">
                        {ticket.createdBy?.name || "-"}
                      </td>
                      <td className="ticketType__td ticketType__tdAction">
                        <div
                          className="ticketType__actionDropdown"
                          ref={openActionId === ticket._id ? actionMenuRef : null}
                        >
                          <button
                            type="button"
                            className="ticketType__actionBtn"
                            onClick={() => toggleAction(ticket._id)}
                          >
                            Action
                            <FaChevronDown className="ticketType__caret" />
                          </button>

                          {openActionId === ticket._id && (
                            <div className="ticketType__actionMenu">
                              {canUpdate && (
                                <button
                                  type="button"
                                  className="ticketType__actionMenuItem"
                                  onClick={() => openEditModal(ticket)}
                                >
                                  Edit
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  className="ticketType__actionMenuItem ticketType__actionMenuItemDelete"
                                  onClick={() => handleDelete(ticket)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {!loading && !error && rows.length === 0 && (
                    <tr>
                      <td
                        className="ticketType__td ticketType__emptyRow"
                        colSpan={8}
                      >
                        <div
                          className="ticketType__emptyState"
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: "12px",
                            padding: "16px 0",
                          }}
                        >
                          <TicketTypeEmptyIcon />
                          <span>No ticket types found.</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="permissionPagePagination">

              <span className="permissionPagePaginationInfo">
                Show {total === 0 ? 0 : startIndex + 1} - {endIndex} of {total}
              </span>

              {totalPages > 1 && (
                <div className="permissionPagePaginationControls">

                  <button
                    type="button"
                    className="permissionPagePaginationArrow"
                    onClick={goToPreviousPage}
                    disabled={currentPage === 1}
                  >
                    <FaChevronLeft />
                  </button>

                  {pageNumbers.map((page) => (
                    <button
                      key={page}
                      type="button"
                      className={`permissionPagePaginationBtn ${currentPage === page
                        ? "permissionPagePaginationActive"
                        : ""
                        }`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    type="button"
                    className="permissionPagePaginationArrow"
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                  >
                    <FaChevronRight />
                  </button>

                </div>
              )}

            </div>
          </div>
        </div>
      </div>

      <CreateTicketTypeModal
        isOpen={isModalOpen && (isEditMode ? canUpdate : canCreate)}
        onClose={closeModal}
        eventId={eventId}
        eventName={eventTitle}
        eventStartDate={eventStartDate}
        eventEndDate={eventEndDate}
        eventDatesLoading={eventDetailsLoading}
        isEditMode={isEditMode}
        selectedTicketType={selectedTicketType}
        currentPage={currentPage}
        rowsPerPage={rowsPerPage}
        search={search}
      />
    </div>
  );
};

export default TicketType;