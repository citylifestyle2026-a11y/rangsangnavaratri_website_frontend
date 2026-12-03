import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FaSearch, FaPlus } from "react-icons/fa";
import CommonListLayout from "../Components/CommonListLayout";
import CommonPageHeader from "../Components/CommonPageHeader";
import CommonSelect from "../Components/CommonSelect";
import CommonSearch from "../Components/CommonSearch";
import CommonTable from "../Components/CommonTable";
import CommonPagination from "../Components/CommonPagination";
import RowActionMenu from "../Components/RowActionMenu";
import CreateCrewModal from "../Components/CreateCrewModal";
import DateRangeFilter from "../Components/DateRangeFilter";
import DeleteRoleModal from "../Components/DeleteRoleModal";
import usePermissions from "../hooks/usePermissions";
import useEventOptions from "../hooks/UseeventOptions";
import { getCrewApi, deleteCrewApi } from "../services/crewService";
import { getCrewCategoriesApi } from "../services/crewCategoryService";
import { getApiErrorMessage } from "../utilits/apiError";
import { showError } from "../utilits/toast";
import { showSuccessDialog } from "../utilits/alerts";
import { formatDateTime } from "../utilits/DateFormat";
import "../assets/CSS/Staff.css";
import "../assets/CSS/ManagePages.css";
import "../assets/CSS/Booking.css";
import "../assets/CSS/Crew.css";

const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50, 100].map((n) => ({ value: n, label: String(n) }));

const EMPTY_FILTERS = {
  crewNumber: "",
  mobileNumber: "",
  name: "",
  eventId: "",
  crewCategoryId: "",
  fromDate: "",
  toDate: "",
};

export default function Crew() {
  const { can } = usePermissions();
  const canCreate = can("create crew");
  const canUpdate = can("update crew");
  const canDelete = can("delete crew");

  const { events } = useEventOptions();
  const [categories, setCategories] = useState([]);

  const [crew, setCrew] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalQuantity, setTotalQuantity] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activePage, setActivePage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [search, setSearch] = useState("");
  // `filters` is what is typed in the filter card; `appliedFilters` is what
  // the list actually uses. Text boxes apply on Search / Enter, the dropdowns
  // and the date range apply straight away (same as the Booking page).
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);

  const [formModal, setFormModal] = useState(null); // { crew|null }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Crew Category filter options
  useEffect(() => {
    (async () => {
      try {
        const res = await getCrewCategoriesApi({ page: 1, limit: 1000 });
        setCategories(res.categories || []);
      } catch {
        setCategories([]);
      }
    })();
  }, []);

  // Typing in the toolbar Search waits half a second before loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm.trim());
      setActivePage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleTextChange = (field) => (e) => {
    const value = field === "mobileNumber" || field === "crewNumber" ? e.target.value.replace(/\D/g, "") : e.target.value;
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleImmediateChange = (field) => (e) => {
    const value = e.target.value;
    setFilters((prev) => ({ ...prev, [field]: value }));
    setAppliedFilters((prev) => ({ ...prev, [field]: value }));
    setActivePage(1);
  };

  const handleSearch = () => {
    setAppliedFilters(filters);
    setActivePage(1);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setSearchTerm("");
    setSearch("");
    setActivePage(1);
  };

  const handleEnter = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCrewApi({
        page: activePage,
        limit: rowsPerPage,
        search,
        crewNumber: appliedFilters.crewNumber,
        name: appliedFilters.name,
        mobileNumber: appliedFilters.mobileNumber,
        eventId: appliedFilters.eventId,
        crewCategoryId: appliedFilters.crewCategoryId,
        fromDate: appliedFilters.fromDate,
        toDate: appliedFilters.toDate,
      });
      setCrew(res.data || []);
      setTotal(res.total || 0);
      setTotalQuantity(res.totalQuantity || 0);
      setTotalPages(Math.max(1, res.totalPages || 1));
    } catch (err) {
      setCrew([]);
      setError(getApiErrorMessage(err, "Failed to load crew members."));
    } finally {
      setLoading(false);
    }
  }, [activePage, rowsPerPage, search, appliedFilters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteCrewApi(deleteTarget._id);
      showSuccessDialog(deleteTarget.name, "deleted successfully.");
      setDeleteTarget(null);
      if (crew.length === 1 && activePage > 1) setActivePage((p) => p - 1);
      else load();
    } catch (err) {
      showError(getApiErrorMessage(err, "Failed to delete."));
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () =>
      [
        { key: "index", label: "#", sortable: false, render: (_, i) => (activePage - 1) * rowsPerPage + i + 1 },
        { key: "crewNumber", label: "ID", sortable: false },
        { key: "name", label: "Name", sortable: false },
        { key: "mobileNumber", label: "Mobile Number", sortable: false },
        { key: "event", label: "Event", sortable: false, render: (c) => c.eventId?.title || "-" },
        { key: "category", label: "Crew Category", sortable: false, render: (c) => c.crewCategoryId?.name || "-" },
        { key: "quantity", label: "Qty", sortable: false },
        {
          key: "createdAt",
          label: "Created On",
          sortable: false,
          render: (c) => (
            <>
              {c.createdBy?.name || "-"}
              <span className="crewCell__sub">{formatDateTime(c.createdAt)}</span>
            </>
          ),
        },
        {
          key: "action",
          label: "Action",
          sortable: false,
          render: (c) => (
            <RowActionMenu
              canEdit={canUpdate}
              canDelete={canDelete}
              onEdit={() => setFormModal({ crew: c })}
              onDelete={() => setDeleteTarget(c)}
            />
          ),
        },
      ].filter((col) => col.key !== "action" || canUpdate || canDelete),
    [activePage, rowsPerPage, canUpdate, canDelete]
  );

  const rangeStart = total === 0 ? 0 : (activePage - 1) * rowsPerPage + 1;
  const rangeEnd = Math.min(activePage * rowsPerPage, total);

  return (
    <CommonListLayout
      pageClassName="staffPage__page"
      mainAreaClassName="staffPage__mainArea"
      contentClassName="staffPage__content"
      headerTitle="Crew Member"
      outsideMainArea={
        <>
          {formModal && (
            <CreateCrewModal
              selectedCrew={formModal.crew}
              isEditMode={Boolean(formModal.crew)}
              onClose={() => setFormModal(null)}
              onSaved={({ name, isEdit }) => {
                setFormModal(null);
                load();
                showSuccessDialog(name, isEdit ? "updated successfully." : "created successfully.");
              }}
            />
          )}

          {deleteTarget && (
            <DeleteRoleModal
              title="Delete Crew Member"
              roleName={deleteTarget.name}
              deleting={deleting}
              onClose={() => setDeleteTarget(null)}
              onConfirm={handleDeleteConfirm}
            />
          )}
        </>
      }
    >
      <CommonPageHeader
        containerClassName="staffPage__topRow"
        title="Crew Member"
        titleClassName="staffPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
        breadcrumb={
          <div className="staffPage__breadcrumb">
            <Link to="/dashboard">
              <span style={{ color: "#9a9ca8" }}>Dashboard</span>
            </Link>
            <span>-</span>
            <span className="staffPage__breadcrumbActive">Crew Members</span>
          </div>
        }
        actions={
          canCreate ? (
            <button type="button" className="staffPage__createButton" onClick={() => setFormModal({ crew: null })}>
              <FaPlus />
              Create Crew Member
            </button>
          ) : null
        }
      />

      {/* Filters — same card as the Booking page */}
      <div className="bookingPage-filterCard appCard">
        <div className="bookingPage-filterGrid">
          <input
            type="text"
            inputMode="numeric"
            className="bookingPage-filterInput"
            placeholder="Crew Id"
            value={filters.crewNumber}
            onChange={handleTextChange("crewNumber")}
            onKeyDown={handleEnter}
          />

          <input
            type="text"
            inputMode="numeric"
            maxLength={10}
            className="bookingPage-filterInput"
            placeholder="Mobile Number"
            value={filters.mobileNumber}
            onChange={handleTextChange("mobileNumber")}
            onKeyDown={handleEnter}
          />

          <input
            type="text"
            className="bookingPage-filterInput"
            placeholder="Name"
            value={filters.name}
            onChange={handleTextChange("name")}
            onKeyDown={handleEnter}
          />

          <CommonSelect
            className="bookingPage-filterSelect"
            value={filters.eventId}
            onChange={handleImmediateChange("eventId")}
            placeholder="All Events"
            options={events.map((ev) => ({ value: ev._id, label: ev.title }))}
          />

          <CommonSelect
            className="bookingPage-filterSelect"
            value={filters.crewCategoryId}
            onChange={handleImmediateChange("crewCategoryId")}
            placeholder="All Crew Categories"
            options={categories.map((c) => ({ value: c._id, label: c.name }))}
          />

          <DateRangeFilter
            align="right"
            fromDate={filters.fromDate}
            toDate={filters.toDate}
            onApply={(from, to) => {
              setFilters((prev) => ({ ...prev, fromDate: from, toDate: to }));
              setAppliedFilters((prev) => ({ ...prev, fromDate: from, toDate: to }));
              setActivePage(1);
            }}
          />
        </div>

        <div className="bookingPage-filterActions">
          <button type="button" className="bookingPage-searchBtn" onClick={handleSearch}>
            Search
          </button>
          <button type="button" className="bookingPage-resetBtn" onClick={handleReset}>
            Reset
          </button>
        </div>
      </div>

      <div className="staffPage__tableCard appCard">
        <div className="staffPage__tableControls">
          <CommonSelect
            className="staffPage__rowsSelect"
            value={rowsPerPage}
            onChange={(e) => {
              setRowsPerPage(Number(e.target.value));
              setActivePage(1);
            }}
            options={ROWS_PER_PAGE_OPTIONS}
          />
          <CommonSearch
            containerClassName="staffPage__searchBox"
            inputClassName="staffPage__searchInput"
            icon={<FaSearch />}
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="staffPage__tableWrapper">
          <CommonTable
            columns={columns}
            data={crew}
            rowKey="_id"
            loading={loading}
            loadingMessage="Loading crew members..."
            error={error}
            emptyMessage="No crew members found."
            tableClassName="staffPage__table"
            thContentClassName="staffPage__thContent"
            sortIconClassName="staffPage__sortIcon"
          />
        </div>

        {!loading && total > 0 && <div className="crewTotals">Total Qty: {totalQuantity}</div>}

        <CommonPagination
          currentPage={activePage}
          totalPages={totalPages}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          totalItems={total}
          showControls={total > rowsPerPage}
          onPageSelect={(page) => setActivePage(page)}
          onPrevious={() => setActivePage((p) => Math.max(1, p - 1))}
          onNext={() => setActivePage((p) => Math.min(totalPages, p + 1))}
          prevDisabled={activePage === 1}
          nextDisabled={activePage === totalPages}
        />
      </div>
    </CommonListLayout>
  );
}
