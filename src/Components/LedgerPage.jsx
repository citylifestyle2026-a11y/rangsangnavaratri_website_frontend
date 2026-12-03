import { Link } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  FaSearch,
  FaPlus,
  FaChevronDown,
  FaSort,
  FaSortUp,
  FaSortDown,
} from "react-icons/fa";

import CommonListLayout from "./CommonListLayout";
import CommonPageHeader from "./CommonPageHeader";
import CommonSearch from "./CommonSearch";
import CommonSelect from "./CommonSelect";
import CommonTable from "./CommonTable";
import CommonPagination from "./CommonPagination";
import DeleteUserModal from "./DeleteUserModal";
import LedgerTagModal from "./LedgerTagModal";
import LedgerEntryModal, {
  getEntryTagName,
} from "./LedgerEntryModal";
import LedgerPaymentModal from "./LedgerPaymentModal";
import LedgerPaymentsModal from "./LedgerPaymentsModal";

import { formatDate } from "../utilits/DateFormat";
import { formatINR } from "../utilits/currency";
import { showError, showSuccess } from "../utilits/toast";
import { getPaid, getPending, getStatus } from "../utilits/ledgerPayments";
import useEventOptions from "../hooks/UseeventOptions";
import "../assets/CSS/Ledger.css";

const ROWS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100].map((n) => ({
  value: n,
  label: String(n),
}));

// Fields the list API can sort by. Other columns render a plain header.
const SORTABLE_COLUMNS = ["name", "amount", "createdAt"];

const getEntryEventName = (entry) => {
  const event = entry?.eventId;
  if (!event) return "Unassigned";
  if (typeof event !== "object") return "Event unavailable";
  return event.title || "Event unavailable";
};

/**
 * LedgerPage
 * ------------------------------------------------------------------
 * The whole Expense / Income screen. Both modules are identical apart
 * from wording and which Redux module / API they use, so each page file
 * (Pages/Expense.jsx, Pages/Income.jsx) just passes a `module` config:
 *
 * module = {
 *   sliceKey: "expense",              // key in the Redux store
 *   title: "Expenses",                // page title + breadcrumb
 *   label: "Expense",                 // singular, used in modals/toasts
 *   addButtonLabel: "Add Expenses",
 *   summaryLabels: { total: "...", payment: "...", pending: "..." },
 *   paymentLabels: { add, view, paidColumn, pendingColumn, single, status },
 *   thunks, clearAction,              // from redux/<module>/
 * }
 * ------------------------------------------------------------------
 */
export default function LedgerPage({ module }) {
  const dispatch = useDispatch();

  const { entries, tags, summary, loading, error, total, totalPages, limit } =
    useSelector((state) => state[module.sliceKey]);
  const { events, loading: eventsLoading, error: eventsError } = useEventOptions();

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [searchTerm, setSearchTerm] = useState("");
  const [search, setSearch] = useState("");

  const [tagFilter, setTagFilter] = useState("");
  const [eventFilter, setEventFilter] = useState("");

  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  const [openActionMenuId, setOpenActionMenuId] = useState(null);

  const [isTagModalOpen, setIsTagModalOpen] = useState(false);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formModalMode, setFormModalMode] = useState("create");
  const [selectedEntry, setSelectedEntry] = useState(null);

  const [deleteEntry, setDeleteEntry] = useState(null);

  // Add payment / view payments of one entry
  const [paymentEntry, setPaymentEntry] = useState(null);
  const [paymentsEntry, setPaymentsEntry] = useState(null);

  const effectiveLimit = limit || rowsPerPage;
  const startIndex = total === 0 ? 0 : (currentPage - 1) * effectiveLimit;
  const endIndex = Math.min(currentPage * effectiveLimit, total);
  const resolvedTotalPages = totalPages || 1;

  // Debounce search before it hits the API.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm);
      setCurrentPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchEntries = useCallback(() => {
    dispatch(
      module.thunks.getAllEntries({
        page: currentPage,
        limit: rowsPerPage,
        search,
        tag: tagFilter || undefined,
        eventId: eventFilter || undefined,
        sortBy,
        sortOrder,
      })
    );
  }, [
    dispatch,
    module,
    currentPage,
    rowsPerPage,
    search,
    tagFilter,
    eventFilter,
    sortBy,
    sortOrder,
  ]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  // Tags feed both the page filter and the Add/Edit modal dropdown.
  useEffect(() => {
    dispatch(module.thunks.getAllTags());
  }, [dispatch, module]);

  useEffect(() => {
    if (eventsError) showError(eventsError);
  }, [eventsError]);

  // Close the row Action dropdown on outside click.
  const actionMenuRef = useRef(null);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        actionMenuRef.current &&
        !actionMenuRef.current.contains(event.target)
      ) {
        setOpenActionMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // The dropdown is drawn with position: fixed (placed from the button's
  // position on screen) so the table's scroll area can never clip it or
  // grow a scrollbar because of it. It opens upward near the bottom edge.
  const [actionMenuPos, setActionMenuPos] = useState(null);

  const handleToggleActionMenu = useCallback((id, event) => {
    const rect = event?.currentTarget?.getBoundingClientRect();
    if (rect) {
      const MENU_HEIGHT = 190;
      setActionMenuPos({
        top: rect.bottom + 6,
        bottom: window.innerHeight - rect.top + 6,
        right: Math.max(8, window.innerWidth - rect.right),
        openUp: window.innerHeight - rect.bottom < MENU_HEIGHT,
      });
    }
    setOpenActionMenuId((prev) => (prev === id ? null : id));
  }, []);

  // A fixed menu would stay behind when the page or table scrolls.
  useEffect(() => {
    if (openActionMenuId === null) return undefined;
    const close = () => setOpenActionMenuId(null);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [openActionMenuId]);

  const handleSort = useCallback((field) => {
    setSortBy((prevField) => {
      if (prevField === field) {
        setSortOrder((prevOrder) => (prevOrder === "asc" ? "desc" : "asc"));
        return prevField;
      }

      setSortOrder("asc");
      return field;
    });

    setCurrentPage(1);
  }, []);

  const handleCreateClick = () => {
    setSelectedEntry(null);
    setFormModalMode("create");
    setIsFormModalOpen(true);
  };

  const handleEditClick = useCallback((entry) => {
    setOpenActionMenuId(null);
    setSelectedEntry(entry);
    setFormModalMode("edit");
    setIsFormModalOpen(true);
  }, []);

  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setSelectedEntry(null);
    setFormModalMode("create");
  };

  const handleAddPaymentClick = useCallback((entry) => {
    setOpenActionMenuId(null);
    setPaymentEntry(entry);
  }, []);

  const handleViewPaymentsClick = useCallback((entry) => {
    setOpenActionMenuId(null);
    setPaymentsEntry(entry);
  }, []);

  const handleDeleteClick = useCallback((entry) => {
    setOpenActionMenuId(null);
    setDeleteEntry(entry);
  }, []);

  const handleDeleteConfirm = async () => {
    if (!deleteEntry) return;

    try {
      const res = await dispatch(
        module.thunks.deleteEntry(deleteEntry._id)
      ).unwrap();

      showSuccess(res?.message || `${module.label} deleted successfully`);

      dispatch(module.clearAction());
      setDeleteEntry(null);

      // Refetch (also refreshes the summary totals) on the current page.
      fetchEntries();
    } catch (err) {
      showError(err || `Failed to delete ${module.label.toLowerCase()}`);
    }
  };

  const renderSortableHeader = useCallback(
    (label, field) => (
      <span
        className="ledgerPage__sortHeader"
        role="button"
        tabIndex={0}
        aria-label={`Sort by ${label}`}
        onClick={() => handleSort(field)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleSort(field);
          }
        }}
      >
        <span
          className={`ledgerPage__sortIcon ${
            sortBy === field ? "ledgerPage__sortIconActive" : ""
          }`}
        >
          {sortBy === field ? (
            sortOrder === "asc" ? (
              <FaSortUp />
            ) : (
              <FaSortDown />
            )
          ) : (
            <FaSort />
          )}
        </span>
        {label}
      </span>
    ),
    [sortBy, sortOrder, handleSort]
  );

  const tableColumns = useMemo(() => {
    const col = (key, label, extra = {}) => {
      const isSortable = SORTABLE_COLUMNS.includes(key);
      return {
        key,
        label: isSortable ? renderSortableHeader(label, key) : label,
        ...(isSortable ? { sortable: false } : {}),
        ...extra,
      };
    };

    return [
      col("createdAt", "Date", {
        render: (entry) => formatDate(entry.date || entry.createdAt),
      }),
      col("eventId", "Event", {
        render: (entry) => getEntryEventName(entry),
      }),
      col("tag", "Tag", {
        render: (entry) => {
          const tagName = getEntryTagName(entry);
          return tagName ? (
            <span className="ledgerPage__tagChip">{tagName}</span>
          ) : (
            "-"
          );
        },
      }),
      col("name", "Name", {
        cellClassName: "ledgerPage__nameCell",
        render: (entry) => entry.name || "-",
      }),
      col("amount", "Amount", {
        cellClassName: "ledgerPage__amountCell",
        render: (entry) => formatINR(entry.amount),
      }),
      col("paid", module.paymentLabels.paidColumn, {
        cellClassName: "ledgerPage__paidCell",
        render: (entry) => formatINR(getPaid(entry)),
      }),
      col("pending", module.paymentLabels.pendingColumn, {
        cellClassName: "ledgerPage__pendingCell",
        render: (entry) => formatINR(getPending(entry)),
      }),
      col("status", "Status", {
        render: (entry) => {
          const status = getStatus(entry);
          return (
            <span className={`ledgerPage__status ledgerPage__status--${status}`}>
              {module.paymentLabels.status[status]}
            </span>
          );
        },
      }),
      col("description", "Description", {
        cellClassName: "ledgerPage__descriptionCell",
        render: (entry) => entry.description || "-",
      }),
      {
        key: "action",
        label: "Actions",
        sortable: false,
        cellStyle: { position: "relative" },
        render: (entry) => (
          <div
            className="ledgerAction__wrapper"
            ref={openActionMenuId === entry._id ? actionMenuRef : null}
          >
            <button
              type="button"
              className="ledgerAction__button"
              onClick={(event) => handleToggleActionMenu(entry._id, event)}
            >
              Action
              <FaChevronDown className="ledgerAction__icon" />
            </button>

            <div
              className={`ledgerAction__menu ${
                openActionMenuId === entry._id ? "ledgerAction__menuOpen" : ""
              }`}
              style={
                openActionMenuId === entry._id && actionMenuPos
                  ? {
                      position: "fixed",
                      right: actionMenuPos.right,
                      left: "auto",
                      top: actionMenuPos.openUp ? "auto" : actionMenuPos.top,
                      bottom: actionMenuPos.openUp ? actionMenuPos.bottom : "auto",
                    }
                  : undefined
              }
            >
              <button
                type="button"
                className="ledgerAction__item"
                onClick={() => handleEditClick(entry)}
              >
                Edit
              </button>
              <button
                type="button"
                className="ledgerAction__item"
                onClick={() => handleAddPaymentClick(entry)}
                disabled={getStatus(entry) === "paid"}
                title={
                  getStatus(entry) === "paid"
                    ? "Nothing pending on this entry"
                    : undefined
                }
              >
                {module.paymentLabels.add}
              </button>
              <button
                type="button"
                className="ledgerAction__item"
                onClick={() => handleViewPaymentsClick(entry)}
              >
                {module.paymentLabels.view}
              </button>
              <button
                type="button"
                className="ledgerAction__item"
                onClick={() => handleDeleteClick(entry)}
              >
                Delete
              </button>
            </div>
          </div>
        ),
      },
    ];
  }, [
    renderSortableHeader,
    openActionMenuId,
    actionMenuPos,
    handleToggleActionMenu,
    handleEditClick,
    handleDeleteClick,
    handleAddPaymentClick,
    handleViewPaymentsClick,
    module,
  ]);

  const tagOptions = useMemo(
    () => tags.map((tag) => ({ value: tag._id, label: tag.name })),
    [tags]
  );

  const eventOptions = useMemo(
    () => events.map((event) => ({ value: event._id, label: event.title })),
    [events]
  );
  const eventFilterOptions = useMemo(
    () => [
      { value: "unassigned", label: "Unassigned" },
      ...eventOptions,
    ],
    [eventOptions]
  );

  const escapeWrap = (onEscape, children) => (
    <div
      tabIndex={-1}
      autoFocus
      onKeyDown={(e) => {
        if (e.key === "Escape") onEscape();
      }}
    >
      {children}
    </div>
  );

  return (
    <CommonListLayout
      pageClassName="ledgerPage__page"
      mainAreaClassName="ledgerPage__mainArea"
      contentClassName="ledgerPage__content"
      headerTitle={module.title}
      outsideMainArea={
        <>
          {isTagModalOpen &&
            escapeWrap(
              () => setIsTagModalOpen(false),
              <LedgerTagModal
                module={module}
                onClose={() => setIsTagModalOpen(false)}
              />
            )}

          {isFormModalOpen &&
            escapeWrap(
              handleCloseFormModal,
              <LedgerEntryModal
                module={module}
                onClose={handleCloseFormModal}
                isEditMode={formModalMode === "edit"}
                editData={selectedEntry}
                onSaved={fetchEntries}
                eventOptions={eventOptions}
                eventsLoading={eventsLoading}
                eventsError={eventsError}
              />
            )}

          {paymentEntry &&
            escapeWrap(
              () => setPaymentEntry(null),
              <LedgerPaymentModal
                module={module}
                entry={paymentEntry}
                onClose={() => setPaymentEntry(null)}
                onSaved={fetchEntries}
              />
            )}

          {paymentsEntry &&
            escapeWrap(
              () => setPaymentsEntry(null),
              <LedgerPaymentsModal
                module={module}
                entry={paymentsEntry}
                onClose={() => setPaymentsEntry(null)}
                onChanged={fetchEntries}
              />
            )}

          {deleteEntry &&
            escapeWrap(
              () => setDeleteEntry(null),
              <DeleteUserModal
                userName={deleteEntry.name}
                entityLabel={module.label.toLowerCase()}
                onClose={() => setDeleteEntry(null)}
                onDelete={handleDeleteConfirm}
              />
            )}
        </>
      }
    >
      <CommonPageHeader
        containerClassName="ledgerPage__topRow"
        title={module.title}
        titleClassName="ledgerPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
        breadcrumb={
          <div className="ledgerPage__breadcrumb">
            <Link to="/dashboard" className="appBreadcrumbLink">
              Dashboard
            </Link>
            <span>-</span>
            <span className="ledgerPage__breadcrumbActive">{module.title}</span>
          </div>
        }
        actions={
          <div className="ledgerPage__headerActions">
            <button
              type="button"
              className="ledgerPage__createButton"
              onClick={() => setIsTagModalOpen(true)}
            >
              <FaPlus />
              Add Tag
            </button>
            <button
              type="button"
              className="ledgerPage__createButton"
              onClick={handleCreateClick}
            >
              <FaPlus />
              {module.addButtonLabel}
            </button>
          </div>
        }
      />

      {/* Summary card */}
      <div className="ledgerPage__summaryCard appCard">
        <p className="ledgerPage__summaryLine">
          {module.summaryLabels.total} :{" "}
          <span className="ledgerPage__summaryValue">
            {formatINR(summary.grossTotal)}
          </span>
        </p>
        <p className="ledgerPage__summaryLine">
          {module.summaryLabels.payment}:{" "}
          <span className="ledgerPage__summaryValue ledgerPage__summaryValueAccent">
            {formatINR(summary.grossPayment)}
          </span>
        </p>
        <p className="ledgerPage__summaryLine">
          {module.summaryLabels.pending}:{" "}
          <span className="ledgerPage__summaryValue ledgerPage__summaryValuePending">
            {formatINR(summary.grossPending)}
          </span>
        </p>
      </div>

      <div className="ledgerPage__tableCard appCard">
        <div className="ledgerPage__tableControls">
          <CommonSelect
            className="ledgerPage__rowsSelect"
            value={rowsPerPage}
            onChange={(e) => {
              setRowsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            options={ROWS_PER_PAGE_OPTIONS}
          />

          <CommonSelect
            className="ledgerPage__rowsSelect ledgerPage__tagSelect"
            value={tagFilter}
            onChange={(e) => {
              setTagFilter(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="All Tags"
            options={tagOptions}
          />

          <CommonSelect
            className="ledgerPage__rowsSelect ledgerPage__tagSelect"
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="All Events"
            options={eventFilterOptions}
            loading={eventsLoading}
          />

          <CommonSearch
            containerClassName="ledgerPage__searchBox"
            inputClassName="ledgerPage__searchInput"
            icon={<FaSearch />}
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
          />
        </div>

        <div className="ledgerPage__tableWrapper">
          <CommonTable
            columns={tableColumns}
            data={entries}
            rowKey="_id"
            loading={loading}
            loadingMessage={`Loading ${module.title.toLowerCase()}...`}
            error={error}
            errorMessage={`Failed to load ${module.title.toLowerCase()}.`}
            emptyMessage={`No ${module.title.toLowerCase()} found.`}
            tableClassName="ledgerPage__table"
            thContentClassName="ledgerPage__thContent"
            sortIconClassName="ledgerPage__sortIcon"
          />
        </div>

        <CommonPagination
          currentPage={currentPage}
          totalPages={resolvedTotalPages}
          rangeStart={total === 0 ? 0 : startIndex + 1}
          rangeEnd={endIndex}
          totalItems={total}
          showControls={total > rowsPerPage}
          onPageSelect={(page) => setCurrentPage(page)}
          onPrevious={() => currentPage > 1 && setCurrentPage(currentPage - 1)}
          onNext={() =>
            currentPage < resolvedTotalPages && setCurrentPage(currentPage + 1)
          }
          prevDisabled={currentPage === 1}
          nextDisabled={currentPage === resolvedTotalPages}
        />
      </div>
    </CommonListLayout>
  );
}
