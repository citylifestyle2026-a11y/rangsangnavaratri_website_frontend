import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import Swal from "sweetalert2";
import CommonEmptyState from "../Components/CommonEmptyState";
import CommonExportButton from "../Components/CommonExportButton";
import CommonListLayout from "../Components/CommonListLayout";
import CommonLoader from "../Components/CommonLoader";
import CommonPageHeader from "../Components/CommonPageHeader";
import CommonPagination from "../Components/CommonPagination";
import CommonSearch from "../Components/CommonSearch";
import CommonSelect from "../Components/CommonSelect";
import CommonStatusSelect from "../Components/CommonStatusSelect";
import CommonStatusTabs from "../Components/CommonStatusTabs";
import CommonTable from "../Components/CommonTable";
import usePermissions from "../hooks/usePermissions";
import { ACCESS } from "../utilits/permissions";
import {
  exportCustomerBookingRequests,
  getCustomerBookingRequests,
  normalizeCustomerBookingRequest,
  updateCustomerBookingRequestStatus,
} from "../services/customerBookingRequestService";
import { showError, showSuccess } from "../utilits/toast";
import "../assets/CSS/BookingList.css";

const STATUSES = [
  { value: "Pending", label: "Pending", color: "#efa51b", className: "pending" },
  { value: "Approved", label: "Approved", color: "#27ae60", className: "approved" },
  { value: "Transfer", label: "Transfer", color: "#9254c8", className: "transfer" },
  { value: "Cancel", label: "Cancel", color: "#df5260", className: "cancel" },
];

const PAGE_SIZES = ["All", "5", "10", "20", "50", "100"].map((value) => ({ value, label: value }));
const SORT_OPTIONS = [
  { value: "newest", label: "Newest booking first" },
  { value: "quantity_desc", label: "High Quantity" },
  { value: "quantity_asc", label: "Low Quantity" },
];

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function optionValue(option) {
  if (typeof option === "string" || typeof option === "number") return String(option);
  return String(option?.value ?? option?._id ?? option?.id ?? option?.name ?? option?.label ?? "");
}

function optionLabel(option) {
  if (typeof option === "string" || typeof option === "number") return String(option);
  return String(option?.label ?? option?.name ?? option?.ticketName ?? option?.passName ?? option?.title ?? "");
}

function statusCount(counts, status) {
  const normalizedCounts = Object.fromEntries(Object.entries(counts || {}).map(([key, value]) => [key.toLowerCase(), Number(value) || 0]));
  if (status.toLowerCase() === "pending") return (normalizedCounts.pending || 0) + (normalizedCounts.requested || 0);
  return normalizedCounts[status.toLowerCase()] || 0;
}

function downloadFilename(response) {
  const disposition = response.headers?.["content-disposition"] || "";
  const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
  const candidate = match?.[1] ? decodeURIComponent(match[1].replace(/"/g, "").trim()) : "";
  const safe = candidate.replace(/[\\/:*?"<>|\r\n]/g, "_");
  if (safe.toLowerCase().endsWith(".xlsx")) return safe;
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return `Online_Booking_List_${date}.xlsx`;
}

function hasXlsxSignature(blob) {
  return blob.slice(0, 2).arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    return bytes[0] === 0x50 && bytes[1] === 0x4b;
  });
}

export default function BookingList() {
  const { allows } = usePermissions();
  const canUpdate = allows(ACCESS.bookingUpdate);
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [ticketTypes, setTicketTypes] = useState([]);
  const [quantities, setQuantities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportLoading, setExportLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [ticketType, setTicketType] = useState("");
  const [quantity, setQuantity] = useState("");
  const [sort, setSort] = useState("newest");
  const [pageSize, setPageSize] = useState("10");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedBookingIds, setSelectedBookingIds] = useState(() => new Set());
  const selectAllRef = useRef(null);
  const requestSequence = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  const requestParams = useMemo(() => ({
    page,
    limit: pageSize === "All" ? "all" : Number(pageSize),
    search,
    status: status === "All" ? "" : status,
    ticketType,
    quantity,
    sort,
  }), [page, pageSize, search, status, ticketType, quantity, sort]);

  const loadBookings = useCallback(async (signal) => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    setError("");
    try {
      const result = await getCustomerBookingRequests(requestParams, { signal });
      if (signal?.aborted || sequence !== requestSequence.current) return;
      setRows(result.items.map(normalizeCustomerBookingRequest));
      setCounts(result.counts);
      setTotal(result.total);
      setTotalPages(Math.max(1, result.totalPages));
      setTicketTypes(result.ticketTypes);
      setQuantities(result.quantities);
      if (pageSize !== "All" && result.totalPages > 0 && page > result.totalPages) {
        setPage(result.totalPages);
      }
    } catch (requestError) {
      if (signal?.aborted || sequence !== requestSequence.current) return;
      const message = requestError.response?.data?.message || requestError.message || "Unable to load online bookings.";
      setError(message);
      setRows([]);
      setCounts({});
      setTotal(0);
      setTotalPages(1);
      setTicketTypes([]);
      setQuantities([]);
    } finally {
      if (!signal?.aborted && sequence === requestSequence.current) setLoading(false);
    }
  }, [requestParams, page, pageSize]);

  useEffect(() => {
    const controller = new AbortController();
    loadBookings(controller.signal);
    return () => controller.abort();
  }, [loadBookings, refreshKey]);

  const filterOptions = useMemo(() => [
    { value: "", label: "All Ticket Types" },
    ...ticketTypes.map((option) => ({ value: optionValue(option), label: optionLabel(option) })).filter((option) => option.value),
  ], [ticketTypes]);
  const quantityOptions = useMemo(() => [
    { value: "", label: "All Quantities" },
    ...[...new Set(quantities.map(optionValue).filter(Boolean))]
      .sort((left, right) => Number(left) - Number(right))
      .map((value) => ({ value, label: value })),
  ], [quantities]);

  const visibleBookingIds = useMemo(() => rows.map((row) => row._id).filter(Boolean), [rows]);
  const allVisibleSelected = visibleBookingIds.length > 0 && visibleBookingIds.every((id) => selectedBookingIds.has(id));
  const someVisibleSelected = visibleBookingIds.some((id) => selectedBookingIds.has(id));

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected && !allVisibleSelected;
    }
  }, [allVisibleSelected, someVisibleSelected]);

  const toggleBookingSelection = useCallback((bookingId) => {
    setSelectedBookingIds((current) => {
      const next = new Set(current);
      if (next.has(bookingId)) next.delete(bookingId);
      else next.add(bookingId);
      return next;
    });
  }, []);

  const toggleVisibleBookingSelection = useCallback(() => {
    setSelectedBookingIds((current) => {
      const next = new Set(current);
      if (visibleBookingIds.every((id) => next.has(id))) {
        visibleBookingIds.forEach((id) => next.delete(id));
      } else {
        visibleBookingIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }, [visibleBookingIds]);

  const tabs = useMemo(() => {
    const allCount = statusCount(counts, "All");
    return [
      { value: "All", label: "All", count: allCount, color: "#4a94c2" },
      ...STATUSES.map((item) => ({ ...item, count: statusCount(counts, item.value) })),
    ];
  }, [counts]);

  const changeStatusFilter = (value) => {
    setStatus(value);
    setPage(1);
  };
  const changeTicketType = (event) => {
    setTicketType(event.target.value);
    setPage(1);
  };
  const changeQuantity = (event) => {
    setQuantity(event.target.value);
    setPage(1);
  };
  const changeSort = (event) => {
    setSort(event.target.value);
    setPage(1);
  };
  const changePageSize = (event) => {
    setPageSize(event.target.value);
    setPage(1);
  };

  const clearFilters = () => {
    setQuery("");
    setSearch("");
    setTicketType("");
    setQuantity("");
    setSort("newest");
    setStatus("All");
    setPage(1);
  };

  const handleStatusChange = useCallback(async (booking, nextStatus) => {
    const retryIssuance = nextStatus === "Approved" && booking.bookingStatus === "Approved" && booking.issuanceStatus !== "Issued";
    if (!canUpdate || (nextStatus === booking.bookingStatus && !retryIssuance)) return;
    if (nextStatus === "Cancel") {
      const confirmation = await Swal.fire({
        title: "Cancel this booking request?",
        text: "Any active tickets already issued for this booking will be cancelled. Refunds are not processed here.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Cancel booking",
        buttonsStyling: false,
        customClass: {
          popup: "customerTicketAlert",
          confirmButton: "customerTicketAlert__confirm",
          cancelButton: "customerTicketAlert__cancel",
        },
      });
      if (!confirmation.isConfirmed) return;
    }

    setUpdatingId(booking._id);
    try {
      await updateCustomerBookingRequestStatus(booking._id, nextStatus);
      showSuccess(nextStatus === "Approved" ? "Booking approved and ticket issuance completed." : "Booking status updated");
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setRefreshKey((value) => value + 1);
      showError(requestError.response?.data?.message || "Unable to update booking status.");
    } finally {
      setUpdatingId("");
    }
  }, [canUpdate]);

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const response = await exportCustomerBookingRequests({
        search,
        status: status === "All" ? "" : status,
        ticketType,
        quantity,
        sort,
      });
      const blob = response.data;
      if (!(blob instanceof Blob) || !(await hasXlsxSignature(blob))) {
        throw new Error("The server did not return a valid Excel workbook.");
      }
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.download = downloadFilename(response);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (requestError) {
      let message = requestError.response?.data?.message || requestError.message || "Unable to export booking data.";
      if (requestError.response?.data instanceof Blob) {
        try {
          const detail = JSON.parse(await requestError.response.data.text());
          message = detail.message || message;
        } catch { /* The response was not a JSON error document. */ }
      }
      showError(message);
    } finally {
      setExportLoading(false);
    }
  };

  const columns = useMemo(() => [
    {
      key: "select",
      label: (
        <input
          ref={selectAllRef}
          className="bookingList__checkbox"
          type="checkbox"
          checked={allVisibleSelected}
          disabled={loading || visibleBookingIds.length === 0}
          onChange={toggleVisibleBookingSelection}
          aria-label="Select all bookings on this page"
        />
      ),
      sortable: false,
      headerClassName: "bookingList__checkHeader",
      cellClassName: "bookingList__checkCell",
      render: (row) => (
        <input
          className="bookingList__checkbox"
          type="checkbox"
          checked={selectedBookingIds.has(row._id)}
          onChange={() => toggleBookingSelection(row._id)}
          aria-label={`Select booking ${row.bookingReference || row._id}`}
        />
      ),
    },
    { key: "serial", label: "ID", sortable: false, render: (_row, index) => (pageSize === "All" ? index + 1 : (page - 1) * Number(pageSize) + index + 1) },
    { key: "name", label: "Name", sortable: false, render: (row) => row.name || "-" },
    { key: "whatsapp", label: "WhatsApp Number", sortable: false, render: (row) => row.whatsappNumber || "-" },
    { key: "eventTicket", label: "Event Ticket", sortable: false, render: (row) => <span className="bookingList__eventTicket"><strong>{row.eventName || "-"}</strong><small>{row.ticketTypeName || "-"}</small></span> },
    { key: "bookingId", label: "Booking ID", sortable: false, render: (row) => <span className="bookingList__reference" title={row.bookingReference}>{row.shortBookingReference || row.bookingReference || "-"}</span> },
    { key: "quantity", label: "Quantity", sortable: false, render: (row) => Math.max(0, row.quantity - (row.cancelledPasses?.length || 0)) },
    { key: "amount", label: "Amount", sortable: false, render: (row) => currency.format(row.totalAmount || 0) },
    { key: "status", label: "Status", sortable: false, render: (row) => {
      const issuanceAge = row.updatedAt
        ? Date.now() - new Date(row.updatedAt).getTime()
        : Number.POSITIVE_INFINITY;
      const staleIssuance = row.issuanceStatus === "Issuing" &&
        (!Number.isFinite(issuanceAge) || issuanceAge > 10 * 60 * 1000);
      const issuanceBusy = row.issuanceStatus === "Issuing" && !staleIssuance;
      return (
      <div className="bookingList__statusCell">
        {canUpdate ? (
          <CommonStatusSelect
            value={row.bookingStatus}
            options={STATUSES.map(({ value, label, className }) => ({ value, label, className }))}
            disabled={loading || updatingId === row._id || issuanceBusy}
            onChange={(event) => handleStatusChange(row, event.target.value)}
            ariaLabel={`Status for booking ${row.bookingReference}`}
          />
        ) : <span className={`bookingList__statusBadge bookingList__statusBadge--${String(row.bookingStatus).toLowerCase()}`}>{row.bookingStatus}</span>}
        {row.bookingStatus === "Approved" && row.issuanceStatus !== "Issued" && (
          <div className="bookingList__issuanceState">
            <small title={row.issuanceError || undefined}>
              {issuanceBusy
                ? "Issuing tickets..."
                : row.issuanceStatus === "Failed"
                  ? row.issuanceError || "Ticket issuance failed"
                  : "Ticket issuance pending"}
            </small>
            {canUpdate && (!issuanceBusy || staleIssuance) && (
              <button
                type="button"
                className="bookingList__retryIssuance"
                disabled={loading || updatingId === row._id}
                onClick={() => handleStatusChange(row, "Approved")}
              >
                Retry issuance
              </button>
            )}
          </div>
        )}
        {row.bookingStatus === "Approved" && row.issuanceStatus === "Issued" && (
          <small className="bookingList__issuanceState bookingList__issuanceState--complete">Tickets issued</small>
        )}
      </div>
    ); } },
    { key: "documents", label: "Documents", sortable: false, render: (row) => (
      <Link className="bookingList__documentsLink" to={`/booking-list/${encodeURIComponent(row._id)}/documents`}>
        View Documents
      </Link>
    ) },
  ], [allVisibleSelected, canUpdate, handleStatusChange, loading, page, pageSize, selectedBookingIds, toggleBookingSelection, toggleVisibleBookingSelection, updatingId, visibleBookingIds]);

  const rangeStart = total === 0 ? 0 : pageSize === "All" ? 1 : (page - 1) * Number(pageSize) + 1;
  const rangeEnd = total === 0 ? 0 : pageSize === "All" ? total : Math.min(page * Number(pageSize), total);

  return (
    <CommonListLayout pageClassName="bookingListPage" contentClassName="bookingListPage__content" headerTitle="Booking List">
      <CommonPageHeader
        containerClassName="bookingList__header"
        leftWrapperClassName="bookingList__headerLeft"
        title="Booking List"
        titleClassName="bookingList__title"
        breadcrumb={
          <nav className="bookingList__breadcrumb" aria-label="Breadcrumb">
            <Link to="/dashboard" className="appBreadcrumbLink">Dashboard</Link>
            <span>/</span>
            <Link to="/booking" className="appBreadcrumbLink">Booking</Link>
            <span>/</span>
            <span aria-current="page">Booking List</span>
          </nav>
        }
        actions={<CommonExportButton onClick={handleExport} loading={exportLoading} disabled={exportLoading} label="Export Data" loadingLabel="Exporting..." className="bookingList__exportButton" />}
      />

      <section className="bookingList__card appCard" aria-label="Online booking list">
        <CommonStatusTabs tabs={tabs} value={status} onChange={changeStatusFilter} loading={loading} ariaLabel="Filter online bookings by status" />

        <div className="bookingList__filters">
          <label className="bookingList__control bookingList__pageSize">
            <span className="bookingList__srOnly">Bookings per page</span>
            <CommonSelect value={pageSize} onChange={changePageSize} options={PAGE_SIZES} className="bookingList__select" />
          </label>
          <CommonSearch
            value={query}
            onChange={(event) => setQuery(event.target.value.slice(0, 120))}
            placeholder="Search bookings..."
            type="search"
            containerClassName="bookingList__search"
            inputClassName="bookingList__searchInput"
            icon={<FaSearch aria-hidden="true" />}
            onClear={() => { setQuery(""); setSearch(""); setPage(1); }}
            clearButtonClassName="bookingList__clearSearch"
          />
          <label className="bookingList__control">
            <span className="bookingList__srOnly">Ticket type</span>
            <CommonSelect value={ticketType} onChange={changeTicketType} options={filterOptions} className="bookingList__select" />
          </label>
          <label className="bookingList__control">
            <span className="bookingList__srOnly">Quantity</span>
            <CommonSelect value={quantity} onChange={changeQuantity} options={quantityOptions} className="bookingList__select" />
          </label>
          <label className="bookingList__control bookingList__sort">
            <span className="bookingList__srOnly">Sort bookings</span>
            <CommonSelect value={sort} onChange={changeSort} options={SORT_OPTIONS} className="bookingList__select" />
          </label>
          <button type="button" className="bookingList__clearFilters" onClick={clearFilters} disabled={status === "All" && !query && !search && !ticketType && !quantity && sort === "newest"}>
            Clear filters
          </button>
        </div>

        <div className="bookingList__tableWrap">
          <CommonTable
            columns={columns}
            data={rows}
            loading={loading}
            loadingMessage={<CommonLoader message="Loading online bookings..." />}
            error={error}
            emptyMessage={<CommonEmptyState wrapperClassName="bookingList__empty" message="No online bookings match these filters." />}
            tableClassName="bookingList__table"
            thContentClassName="bookingList__thContent"
            stateCellClassName="bookingList__stateCell"
          />
        </div>
        {error && <div className="bookingList__retry"><button type="button" onClick={() => setRefreshKey((value) => value + 1)}>Retry</button></div>}
        <CommonPagination
          currentPage={page}
          totalPages={totalPages}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          totalItems={total}
          rangeLabel="Showing"
          showControls={pageSize !== "All" && totalPages > 1}
          onPageSelect={setPage}
          onPrevious={() => setPage((value) => Math.max(1, value - 1))}
          onNext={() => setPage((value) => Math.min(totalPages, value + 1))}
          prevDisabled={page <= 1 || loading}
          nextDisabled={page >= totalPages || loading}
          pageButtonDisabled={loading}
          containerClassName="bookingList__pagination"
          infoClassName="bookingList__paginationInfo"
          controlsClassName="bookingList__paginationControls"
          arrowClassName="bookingList__pageArrow"
          buttonClassName="bookingList__pageNumber"
          activeButtonClassName="bookingList__pageNumber--active"
        />
      </section>
    </CommonListLayout>
  );
}
