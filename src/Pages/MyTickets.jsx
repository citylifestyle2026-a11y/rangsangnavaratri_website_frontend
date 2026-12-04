import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaDownload } from "react-icons/fa";
import Swal from "sweetalert2";
import customerApi from "../api/customerApi";
import SiteHeader from "../Components/Home/SiteHeader";
import { showError, showSuccess } from "../utilits/toast";
import "../assets/CSS/MyTickets.css";

const isMobileVerificationError = (error) =>
  error.response?.status === 403 && /verify your mobile number/i.test(error.response?.data?.message || "");

// Kept development-only so a production customer account never sees test data.
const transferDemoTicket = {
  _id: "transfer-demo-ticket",
  bookingNumber: "DEMO-TRANSFER-001",
  eventName: "Transfer Ticket Demo",
  eventVenue: "Development preview",
  passDate: "2099-10-01T19:00:00.000Z",
  status: "Active",
  ticketNumber: "DEMO-001",
  ticketTypeName: "Test Pass",
  isTransferDemo: true,
};

const ticketYear = (ticket) => {
  const value = ticket.passDate || ticket.eventDate || ticket.createdAt;
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? String(date.getFullYear()) : "";
};

export default function MyTickets() {
  const ticketTabs = ["All", "Pending", "Used", "Cancelled", "Transferred"];
  const [tickets, setTickets] = useState([]);
  const [tab, setTab] = useState("All");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [year, setYear] = useState("");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const load = async () => {
    setLoading(true);
    try {
      const status = tab === "All" ? "" : tab === "Upcoming" ? "Active" : tab;
      const { data } = await customerApi.get("/customer/tickets", { params: { page, limit: 10, status } });
      setTickets(data.data || []);
      setPagination(data.pagination);
    } catch (error) {
      if (!isMobileVerificationError(error)) {
        showError(error.response?.data?.message || "Unable to load tickets.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [tab, page]);

  const canAct = (ticket) => {
    if (ticket.status !== "Active") return false;
    const pass = ticket.passDate ? new Date(ticket.passDate) : ticket.eventDate ? new Date(ticket.eventDate) : null;
    return pass ? pass >= new Date(new Date().toDateString()) : false;
  };

  const downloadTicket = (ticket) => {
    if (!ticket.ticketPdfUrl) {
      showError("Ticket PDF is not available yet for this registration.");
      return;
    }
    const link = document.createElement("a");
    link.href = ticket.ticketPdfUrl;
    link.download = `${ticket.ticketNumber || "ticket"}.pdf`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const cancelTicket = async (ticket) => {
    const result = await Swal.fire({
      title: "Cancel this ticket?",
      text: "This cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Cancel Ticket",
      buttonsStyling: false,
      customClass: {
        popup: "customerTicketAlert",
        confirmButton: "customerTicketAlert__confirm",
        cancelButton: "customerTicketAlert__cancel",
      },
    });
    if (!result.isConfirmed) return;
    setBusyId(ticket._id);
    try {
      await customerApi.post(`/customer/tickets/${ticket._id}/cancel`);
      showSuccess("Ticket cancelled successfully");
      setTickets((current) => current.map((item) => item._id === ticket._id ? { ...item, status: "Cancelled" } : item));
    } catch (error) {
      if (!isMobileVerificationError(error)) {
        showError(error.response?.data?.message || "Unable to cancel ticket.");
      }
    } finally {
      setBusyId("");
    }
  };

  const changeTab = (next) => { setTab(next); setPage(1); };
  const visibleTickets = import.meta.env.DEV && tab === "All"
    ? [transferDemoTicket, ...tickets]
    : tickets;
  // Always offer a consistent historical range, even when the current page
  // has no ticket from a particular year.
  const ticketYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: currentYear - 2015 + 1 }, (_, index) => String(currentYear - index));
  }, []);
  const filteredTickets = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return visibleTickets.filter((ticket) => {
      const matchesYear = !year || ticketYear(ticket) === year;
      const searchable = [ticket.eventName, ticket.ticketTypeName, ticket.ticketNumber, ticket.bookingNumber, ticket.eventVenue]
        .filter(Boolean).join(" ").toLowerCase();
      return matchesYear && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [query, visibleTickets, year]);
  const clearFilters = () => { setYear(""); setQuery(""); };

  return (
    <div className="publicSite customerAccount">
      <SiteHeader homeTheme />
      <main className="myTicketsPage">
        <h1>Booked Tickets</h1>
        <div className="ticketTabs" role="tablist" aria-label="Ticket status">
          {ticketTabs.map((item) => <button key={item} role="tab" aria-selected={tab === item} className={tab === item ? "ticketTabActive" : ""} onClick={() => changeTab(item)}>{item}</button>)}
        </div>
        <section className="ticketFilters" aria-label="Filter booked tickets">
          <label>Ticket year<select value={year} onChange={(event) => setYear(event.target.value)}><option value="">All years</option>{ticketYears.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
          <label className="ticketFilters__search">Search tickets<input value={query} onChange={(event) => setQuery(event.target.value.slice(0, 100))} placeholder="Event, ticket or booking number" maxLength="100" /></label>
          <button type="button" onClick={clearFilters} disabled={!year && !query}>Clear filters</button>
        </section>
        {loading ? <div className="ticketSkeleton" aria-label="Loading tickets" /> : visibleTickets.length === 0 ? <div className="ticketEmpty"><h2>No tickets yet</h2><Link to="/home">Go to Home</Link></div> : filteredTickets.length === 0 ? <div className="ticketEmpty"><h2>No matching tickets</h2><p>Try a different year, event name, ticket number, or booking number.</p><button type="button" className="ticketEmpty__clear" onClick={clearFilters}>Clear filters</button></div> : (
          <div className="ticketList">
            {filteredTickets.map((ticket) => (
              <article className="ticketCard" key={ticket._id}>
                <div className="ticketCardMain">
                  {ticket.qrImage && <img className="ticketQr" src={ticket.qrImage} alt="Ticket QR code" />}
                  <div><h2>{ticket.eventName}</h2><p>{ticket.passDate ? new Date(ticket.passDate).toLocaleString() : ticket.eventDate ? new Date(ticket.eventDate).toLocaleString() : "-"}</p><p>{ticket.eventVenue}</p><p>{ticket.ticketTypeName}</p><p>Ticket: {ticket.ticketNumber}</p><p>Booking: {ticket.bookingNumber}</p><span className={`ticketStatus ticketStatus${ticket.status}`}>{ticket.status}</span>{ticket.isTransferDemo && <span className="ticketDemoBadge">Demo · UI test only</span>}{ticket.ticketPdfUrl && <a href={ticket.ticketPdfUrl} target="_blank" rel="noreferrer">View / Download PDF</a>}</div>
                </div>
                <div className="ticketCardActions">
                  <button type="button" className="ticketDownload" onClick={() => downloadTicket(ticket)} aria-label={`Download PDF for ticket ${ticket.ticketNumber || ""}`}><FaDownload /> Download PDF</button>
                  <button type="button" className="ticketTransfer" disabled={!canAct(ticket) || busyId === ticket._id} title={!canAct(ticket) ? "Transfer is unavailable unless the ticket is Active and has not passed" : "Transfer ticket"} onClick={() => navigate(`/transfer-ticket/${ticket._id}`, { state: { ticket } })}>Transfer Ticket</button>
                  <button type="button" className="ticketCancel" disabled={ticket.isTransferDemo || !canAct(ticket) || busyId === ticket._id} title={ticket.isTransferDemo ? "Demo tickets cannot be cancelled" : !canAct(ticket) ? "Cancellation is unavailable unless the ticket is Active and has not passed" : "Cancel ticket"} onClick={() => cancelTicket(ticket)}>Cancel Ticket</button>
                </div>
              </article>
            ))}
          </div>
        )}
        {!year && !query && pagination && pagination.totalPages > 1 && <div className="ticketPagination"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>{page} / {pagination.totalPages}</span><button disabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
      </main>
    </div>
  );
}
