import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CommonEmptyState from "../Components/CommonEmptyState";
import CommonLoader from "../Components/CommonLoader";
import CommonStatusTabs from "../Components/CommonStatusTabs";
import CustomerBookingCard from "../Components/CustomerBookingCard";
import CommonConfirmModal from "../Components/CommonConfirmModal";
import TicketActionButtons from "../Components/TicketActionButtons";
import SiteHeader from "../Components/Home/SiteHeader";
import {
  cancelCustomerTicket,
  downloadCustomerTicketPdf,
  getMyCustomerTickets,
} from "../services/customerTicketService";
import {
  getMyCustomerBookingRequests,
  normalizeCustomerBookingRequest,
} from "../services/customerBookingRequestService";
import { showError, showSuccess } from "../utilits/toast";
import "../assets/CSS/MyTickets.css";

const TICKET_TABS = [
  { value: "All", label: "All Tickets" },
  { value: "Approved", label: "Approved", color: "#198754" },
  { value: "Pending", label: "Pending", color: "#d48a17" },
  { value: "Used", label: "Used", color: "#65728b" },
  { value: "Cancelled", label: "Cancelled", color: "#c74343" },
  { value: "Transferred", label: "Transferred", color: "#9254c8" },
];

const ticketYear = (ticket) => {
  const value = ticket.passDate || ticket.eventDate || ticket.createdAt;
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? String(date.getFullYear()) : "";
};

const getTicketActionEligibility = (ticket) => {
  if (typeof ticket.actionsEligible === "boolean") return ticket.actionsEligible;
  if (ticket.status !== "Active" || (ticket.bookingRequestId && ticket.bookingStatus !== "Approved")) return false;
  const passDate = ticket.passDate ? new Date(ticket.passDate) : null;
  if (!passDate || Number.isNaN(passDate.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return passDate >= today &&
    (!ticket.eventEndDate || new Date(ticket.eventEndDate) >= new Date()) &&
    ticket.eventStatus !== "Expired";
};

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const ticketFilename = (response, ticket) => {
  const disposition = response.headers?.["content-disposition"] || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return match?.[1] || `${String(ticket.ticketNumber || "ticket").replace(/[^a-zA-Z0-9._-]/g, "_")}.pdf`;
};

export default function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [bookingRequests, setBookingRequests] = useState([]);
  const [tab, setTab] = useState("All");
  const [page, setPage] = useState(1);
  const activeLoad = useRef(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const reasonReady = Boolean(reason && (reason !== "Other" || note.trim()));
  const [cancelTarget, setCancelTarget] = useState(null);
  const [year, setYear] = useState("");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const load = useCallback(async (background = false) => {
    activeLoad.current?.abort();
    const controller = new AbortController();
    activeLoad.current = controller;
    const { signal } = controller;
    if (!background) setLoading(true);
    try {
      const requests = await getMyCustomerBookingRequests({ signal });
      if (signal.aborted) return;
      setBookingRequests(requests.items.map(normalizeCustomerBookingRequest));
      const params = { limit: 50 };
      if (tab === "Approved") params.bookingStatus = "Approved";
      if (tab === "Used" || tab === "Cancelled") params.status = tab;
      if (tab === "Transferred") params.transferred = "true";
      const items = [];
      if (tab !== "Pending") {
        let cursor = 1;
        let result;
        do {
          result = await getMyCustomerTickets({ ...params, page: cursor++ }, { signal });
          items.push(...(result.data || []));
        } while (!signal.aborted && cursor <= result.pagination?.totalPages);
      }
      if (!signal.aborted) setTickets(items);
    } catch (error) {
      if (!signal.aborted) {
        setTickets([]);
        showError(error.response?.data?.message || "Unable to load tickets.");
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
    const refresh = () => { if (!document.hidden) load(true); };
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      activeLoad.current?.abort();
    };
  }, [load]);

  useEffect(() => {
    const waitingForUpdate = bookingRequests.some((request) =>
      request.bookingStatus === "Pending" ||
      (request.bookingStatus === "Approved" && request.issuanceStatus === "Issuing")
    );
    if (loading || !waitingForUpdate) return undefined;

    const hasIssuanceInProgress = bookingRequests.some((request) =>
      request.bookingStatus === "Approved" && request.issuanceStatus === "Issuing"
    );
    const timer = window.setTimeout(() => load(true), hasIssuanceInProgress ? 2000 : 10000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [bookingRequests, load, loading]);

  const changeTab = (next) => {
    setTab(next);
    setPage(1);
  };

  const visibleBookingRequests = useMemo(() => {
    return bookingRequests.filter((request) => {
      if (tab === "All") return true;
      if (tab === "Approved" || tab === "Pending") return request.bookingStatus === tab;
      if (tab === "Cancelled") return ["Cancel", "Cancelled"].includes(request.bookingStatus);
      if (tab === "Transferred") return ["Transfer", "Transferred"].includes(request.bookingStatus);
      return false;
    });
  }, [bookingRequests, tab]);

  const ticketYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return [...new Set([...tickets.map(ticketYear), ...bookingRequests.map(ticketYear), ...Array.from({ length: Math.max(1, currentYear - 2015 + 1) }, (_, index) => String(currentYear - index))])].filter(Boolean).sort().reverse();
  }, [tickets, bookingRequests]);

  const filteredTickets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const matchesYear = !year || ticketYear(ticket) === year;
      const searchable = [
        ticket.eventName,
        ticket.ticketTypeName,
        ticket.ticketNumber,
        ticket.bookingNumber,
        ticket.bookingReference,
        ticket.eventVenue,
      ].filter(Boolean).join(" ").toLowerCase();
      return matchesYear && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [query, tickets, year]);

  const filteredBookingRequests = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const ids = new Set(filteredTickets.map(ticket => String(ticket.bookingRequestId)));
    const refs = new Set(filteredTickets.map(ticket => ticket.bookingReference).filter(Boolean));
    return visibleBookingRequests.filter((request) => {
      if (ids.has(String(request._id)) || refs.has(request.bookingReference)) return false;
      const matchesYear = !year || ticketYear(request) === year;
      const searchable = [
        request.eventName,
        request.ticketTypeName,
        request.bookingReference,
        request.name,
        request.whatsappNumber,
      ].filter(Boolean).join(" ").toLowerCase();
      return matchesYear && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [query, visibleBookingRequests, year, filteredTickets]);

  const totalPages = Math.max(1, Math.ceil((filteredBookingRequests.length + filteredTickets.length) / 10));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * 10;
  const requestPage = filteredBookingRequests.slice(start, start + 10);
  const ticketPage = filteredTickets.slice(Math.max(0, start - filteredBookingRequests.length), Math.max(0, start + 10 - filteredBookingRequests.length));

  const clearFilters = () => {
    setYear("");
    setQuery("");
  };

  const downloadTicket = async (ticket) => {
    setBusyId(`download:${ticket._id}`);
    try {
      const response = await downloadCustomerTicketPdf(ticket._id);
      const blob = new Blob([response.data], { type: "application/pdf" });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = ticketFilename(response, ticket);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      showError(error.message || "Unable to download this ticket PDF.");
    } finally {
      setBusyId("");
    }
  };

  const confirmCancel = async () => {
    if (!cancelTarget || !reasonReady) return;
    const target = cancelTarget;
    setBusyId(`cancel:${target._id}`);
    try {
      await cancelCustomerTicket(target._id, { reason, note: reason === "Other" ? note.trim() : "" });
      showSuccess("Ticket cancelled successfully.");
      setCancelTarget(null);
      await load();
    } catch (error) {
      showError(error.response?.data?.message || "Unable to cancel ticket.");
    } finally {
      setBusyId("");
    }
  };

  const hasNoRecords = tickets.length === 0 && bookingRequests.length === 0;
  const hasNoFilteredRecords = filteredTickets.length === 0 && filteredBookingRequests.length === 0;

  return (
    <div className="publicSite customerAccount">
      <SiteHeader homeTheme />
      <main className="myTicketsPage">
        <h1>Booked Tickets</h1>
        <CommonStatusTabs
          tabs={TICKET_TABS}
          value={tab}
          onChange={changeTab}
          loading={loading}
          ariaLabel="Filter booked tickets"
          className="ticketTabs"
          buttonClassName="ticketTab"
          activeClassName="ticketTabActive"
        />
        <section className="ticketFilters" aria-label="Filter booked tickets">
          <label>Ticket year
            <select value={year} onChange={(event) => setYear(event.target.value)}>
              <option value="">All years</option>
              {ticketYears.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label className="ticketFilters__search">Search tickets
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value.slice(0, 100))}
              placeholder="Event, ticket or booking number"
              maxLength="100"
            />
          </label>
          <button type="button" onClick={clearFilters} disabled={!year && !query}>Clear filters</button>
        </section>

        {loading && <CommonLoader message="Loading tickets and booking requests..." wrapperClassName="ticketLoading" />}
        {!loading && (
          <div className="ticketResults">
            {hasNoRecords && (
              <div className="ticketEmpty">
                <CommonEmptyState message="No tickets or booking requests yet" icon={null} wrapperClassName="ticketEmptyState" textClassName="ticketEmpty__message" />
                <Link to="/home">Go to Home</Link>
              </div>
            )}
            {!hasNoRecords && hasNoFilteredRecords && (
              <div className="ticketEmpty">
                <CommonEmptyState
                  message={tab === "Approved" ? "No approved tickets found." : "No matching tickets."}
                  icon={null}
                  wrapperClassName="ticketEmptyState"
                  textClassName="ticketEmpty__message"
                />
                {tab !== "Approved" && <p>Try a different year, event name, ticket number, or booking number.</p>}
                {(year || query) && <button type="button" className="ticketEmpty__clear" onClick={clearFilters}>Clear filters</button>}
              </div>
            )}

            {requestPage.length > 0 && (
              <section className="ticketRequestSection" aria-labelledby="ticketRequestHeading">
                <h2 id="ticketRequestHeading">Online booking requests</h2>
                <div className="ticketList">
                  {requestPage.map((request) => {
                    const issuancePending = request.bookingStatus === "Approved" && request.issuanceStatus !== "Issued";
                    const issuanceFailed = request.issuanceStatus === "Failed";
                    return (
                      <CustomerBookingCard
                        key={`request-${request._id || request.bookingReference}`}
                        className="ticketCard--request"
                        title={request.eventName}
                        subtitle={request.ticketTypeName}
                        details={[
                          `Booking ID: ${request.bookingReference}`,
                          `Quantity: ${request.quantity}`,
                          `Total amount: ${formatAmount(request.totalAmount)}`,
                        ]}
                        status={request.bookingStatus}
                        statusClassName={`ticketStatus${request.bookingStatus}`}
                        notice={issuancePending
                          ? issuanceFailed
                            ? "Ticket issuance could not complete. The organizer can retry."
                            : "Approval received. Ticket issuance is pending."
                          : request.bookingStatus === "Approved" ? "Tickets issued. Ticket details are currently unavailable." : undefined}
                      />
                    );
                  })}
                </div>
              </section>
            )}

            {ticketPage.length > 0 && (
              <div className="ticketList">
                {ticketPage.map((ticket) => {
                  const actionEligible = getTicketActionEligibility(ticket);
                  const cancelEligible = actionEligible &&
                    (ticket.cancelEligible ?? (!ticket.eventDate || new Date(ticket.eventDate) > new Date()));
                  const displayStatus = ticket.status === "Active" && ticket.bookingStatus === "Approved"
                    ? "Approved"
                    : ticket.status;
                  const statusClass = displayStatus === "Approved"
                    ? "ticketStatusApproved"
                    : `ticketStatus${displayStatus}`;
                  return (
                    <CustomerBookingCard
                      key={ticket._id}
                      title={ticket.eventName}
                      subtitle={ticket.passDate ? new Date(ticket.passDate).toLocaleString() : ticket.eventDate ? new Date(ticket.eventDate).toLocaleString() : "-"}
                      details={[
                        ticket.eventVenue,
                        ticket.ticketTypeName,
                        `Ticket: ${ticket.ticketNumber || "-"}`,
                        `Booking: ${ticket.bookingReference || ticket.bookingNumber || "-"}`,
                        ticket.quantity != null && `Quantity: ${ticket.quantity}`,
                        ticket.pricePerPass != null && `Price per pass: ${formatAmount(ticket.pricePerPass)}`,
                        ticket.totalAmount != null && `Total amount: ${formatAmount(ticket.totalAmount)}`,
                      ]}
                      qrImage={ticket.qrImage}
                      status={displayStatus}
                      statusClassName={statusClass}
                      notice={ticket.bookingRequestId && ticket.issuanceStatus !== "Issued"
                        ? "Approval received. Ticket issuance is pending."
                        : undefined}
                      actions={(
                        <TicketActionButtons
                          ticketLabel={ticket.ticketNumber}
                          onTransfer={() => navigate(`/transfer-ticket/${ticket._id}`, { state: { ticket } })}
                          onCancel={() => { setReason(""); setNote(""); setCancelTarget(ticket); }}
                          onDownload={() => downloadTicket(ticket)}
                          transferDisabled={!actionEligible || busyId === `cancel:${ticket._id}`}
                          cancelDisabled={!cancelEligible || busyId === `cancel:${ticket._id}`}
                          downloadDisabled={!actionEligible || busyId === `download:${ticket._id}`}
                          downloadLoading={busyId === `download:${ticket._id}`}
                        />
                      )}
                    />
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="ticketPagination">
                <button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
                <span>{currentPage} / {totalPages}</span>
                <button disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</button>
              </div>
            )}
          </div>
        )}
        <CommonConfirmModal
          open={Boolean(cancelTarget)}
          message="Are you sure you want to cancel this ticket?"
          title="Cancel pass"
          confirmLabel="Cancel Pass"
          confirmDisabled={!reasonReady}
          closeLabel="Close"
          confirmLoading={busyId.startsWith("cancel:")}
          onConfirm={confirmCancel}
          onClose={() => !busyId.startsWith("cancel:") && setCancelTarget(null)}
        >
          <label className="passCancelField">Reason
            <select aria-label="Reason" value={reason} disabled={Boolean(busyId)} onChange={event => setReason(event.target.value)}>
              <option value="">Select a reason</option>
              {["Plans changed", "Unable to attend", "Booked by mistake", "Other"].map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
          {reason === "Other" && <label className="passCancelField">Your reason
            <textarea maxLength={250} value={note} disabled={Boolean(busyId)} onChange={event => setNote(event.target.value)} />
          </label>}
        </CommonConfirmModal>
      </main>
    </div>
  );
}

