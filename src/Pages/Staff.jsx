import {
  useState, useRef, useEffect, useCallback, useMemo
} from "react";
import { FaSearch, FaChevronDown, FaPlus } from "react-icons/fa";
import CreateStaffModal from "../Components/CreateStaffModal";
import DeleteConfirmModal from "../Components/DeleteConfirmModal";
import CommonTable from "../Components/CommonTable";
import CommonSearch from "../Components/CommonSearch";
import CommonSelect from "../Components/CommonSelect";
import CommonPagination from "../Components/CommonPagination";
import CommonPageHeader from "../Components/CommonPageHeader";
import CommonListLayout from "../Components/CommonListLayout";
import "../assets/CSS/Staff.css";
import { useDispatch, useSelector } from "react-redux";
import { deleteStaff, fetchStaff } from '../redux/staff/staffThunk';
import { showError, showSuccess } from "../utilits/toast";
import { clearStaffState } from "../redux/staff/staffSlice";
import { Link } from "react-router-dom";
import { getErrorText } from "../utilits/apiError";
import usePermissions from "../hooks/usePermissions";
const LOGO_AVATAR = "https://ui-avatars.com/api/?name=SA&background=17a2b8&color=fff&bold=true";

// Options for the "rows per page" select. Lives in the page (not inside
// CommonSelect) since CommonSelect must never hardcode page-specific options.
const ROWS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100].map((n) => ({
  value: n,
  label: String(n),
}));

export default function Staff() {
  const dispatch = useDispatch();
  // What this person's role allows on this page (Admin: everything).
  const { can } = usePermissions();
  const canCreate = can("create user");
  const canUpdate = can("update user");
  const canDelete = can("delete user");
  const [activePage, setActivePage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { staff, loading, error, pagination } = useSelector(
    (state) => state.staff
  );
  // searchTerm tracks the raw input value; search is the debounced value
  // actually sent to the API. Previously there was only searchTerm, and it
  // was used directly as the fetchStaff dependency — firing a request on
  // every keystroke instead of after the user pauses typing, unlike the
  // debounced pattern already used in Event.jsx/TicketType.jsx.
  const [searchTerm, setSearchTerm] = useState("");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Tracks which row's Action dropdown is currently open
  const [openActionMenuId, setOpenActionMenuId] = useState(null);

  // Tracks whether the modal is in "create" or "edit" mode
  const [modalMode, setModalMode] = useState("create");

  // Holds the staff member selected for editing
  const [selectedStaff, setSelectedStaff] = useState(null);

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteStaffName, setDeleteStaffName] = useState("");
  const [deleteStaffId, setDeleteStaffId] = useState(null);
  const currentPage = activePage;
  const totalPages = pagination?.totalPages || 1;
  const totalEntries = pagination?.total || 0;
  const limit = pagination?.limit || rowsPerPage;

  const startIndex = totalEntries === 0 ? 0 : (currentPage - 1) * limit;
  const endIndex = Math.min(currentPage * limit, totalEntries);

  // Debounce the search input before it affects the API call / page reset.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm);
      setActivePage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch staff
  useEffect(() => {
    dispatch(
      fetchStaff({
        page: activePage,
        limit: rowsPerPage,
        search,
      })
    );
  }, [dispatch, activePage, rowsPerPage, search]);
  // Ref for detecting outside clicks to close the action dropdown
  const actionMenuRef = useRef(null);
  // action drpdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target)) {
        setOpenActionMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);
  // Wrapped in useCallback (stable identity, empty deps — this only calls
  // the setState updater form, which never changes) so it doesn't force
  // staffTableColumns/CommonTable to recompute/re-render on every render.
  const handleToggleActionMenu = useCallback((staffId) => {
    setOpenActionMenuId((prev) => (prev === staffId ? null : staffId));
  }, []);
  // pagination
  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setActivePage(currentPage - 1);
    }
  };
  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setActivePage(currentPage + 1);
    }
  };

  // Wrapped in useCallback for the same reason as handleToggleActionMenu
  // above — only calls stable setState updaters, so an empty dep array is
  // correct and keeps this handler's identity stable across renders.
  const handleEditClick = useCallback((staffMember) => {
    setSelectedStaff(staffMember);
    setModalMode("edit");
    setIsModalOpen(true);
    setOpenActionMenuId(null);
  }, []);

  // Same as above.
  const handleDeleteClick = useCallback((staffMember) => {
    setDeleteStaffId(staffMember._id);
    setDeleteStaffName(staffMember.name);
    setIsDeleteModalOpen(true);
    setOpenActionMenuId(null);
  }, []);

  const handleCreateClick = () => {
    setSelectedStaff(null);
    setModalMode("create");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedStaff(null);
    setModalMode("create");
  };

  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setDeleteStaffName("");
  };
  // Delete staff
  const handleDeleteStaff = async () => {
    try {
      const res = await dispatch(deleteStaff(deleteStaffId)).unwrap();

      showSuccess(res.message);

      // Refetch so the deactivated staff member disappears from the list
      // immediately, using the list's current page/limit/search rather
      // than resetting them.
      dispatch(
        fetchStaff({
          page: activePage,
          limit: rowsPerPage,
          search,
        })
      );

      dispatch(clearStaffState());

      handleCloseDeleteModal();
    } catch (err) {
      showError(getErrorText(err, "Failed to delete staff"));
    }
  };

  // Column configuration passed to CommonTable. This mirrors exactly what
  // the previous inline <table> markup rendered for each column — only the
  // markup has moved, the cell content/handlers/refs are unchanged.
  //
  // Wrapped in useMemo (deps: only the values these render functions
  // actually close over) so CommonTable — which can render up to a full
  // page of rows — doesn't rebuild this array and re-render on every
  // keystroke of the search box before the debounce fires. It still
  // recomputes whenever openActionMenuId changes, since the Action
  // column's render output depends on it.
  const staffTableColumns = useMemo(() => [
    {
      key: "image",
      label: "Image",
      sortable: false,
      render: (staffMember) => (
        <img
          src={
            staffMember.profileImage ||
            `${LOGO_AVATAR}&name=${encodeURIComponent(staffMember.name)}`
          }
          alt={staffMember.name}
          className="staffPage__avatar"
        />
      ),
    },
    {
      key: "name",
      label: "Name",
      cellClassName: "staffPage__staffName",
      render: (staffMember) => staffMember.name,
    },
    {
      key: "email",
      label: "Email",
      render: (staffMember) => staffMember.email || "-",
    },
    {
      key: "mobile",
      label: "Mobile No",
      render: (staffMember) => staffMember.mobile,
    },
    {
      key: "role",
      label: "Role",
      render: (staffMember) => staffMember.roleName || (typeof staffMember.role === "object" ? staffMember.role?.name : staffMember.role) || "-",
    },
    {
      key: "createdBy",
      label: "Created By",
      // `createdBy` is populated by the backend (staff.service.js getStaffList
      // -> .populate("createdBy", "name")) with the Admin who created the
      // staff member. Falls back to "-" for staff created before this field
      // existed, or if population ever comes back empty for any reason,
      // so the table never shows "undefined"/blank.
      render: (staffMember) => staffMember.createdBy?.name || "-",
    },
    {
      key: "created",
      label: "Created",
      render: (staffMember) =>
        new Date(staffMember.createdAt)
          .toLocaleString("en-GB", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
          .replace(",", "")
          .replace(/\//g, "-"),
    },
    {
      key: "action",
      label: "Action",
      sortable: false,
      cellStyle: { position: "relative" },
      render: (staffMember) => (
        <div
          className="staffAction__wrapper"
          ref={openActionMenuId === staffMember._id ? actionMenuRef : null}
        >
          <button
            type="button"
            className="staffAction__button"
            onClick={() => handleToggleActionMenu(staffMember._id)}
          >
            Action
            <FaChevronDown className="staffAction__icon" />
          </button>

          <div
            className={`staffAction__menu ${openActionMenuId === staffMember._id ? "staffAction__menuOpen" : ""
              }`}
          >
            {canUpdate && (
              <button
                type="button"
                className="staffAction__item staffAction__itemEdit"
                onClick={() => handleEditClick(staffMember)}
              >
                Edit
              </button>
            )}

            {canDelete && (
              <button
                type="button"
                className="staffAction__item staffAction__itemDelete"
                onClick={() => handleDeleteClick(staffMember)}
              >
                Delete
              </button>
            )}
          </div>
        </div>
      ),
    },
  ].filter((col) => col.key !== "action" || canUpdate || canDelete), // no Edit/Delete rights -> no Action column
  [openActionMenuId, handleToggleActionMenu, handleEditClick, handleDeleteClick, canUpdate, canDelete]);

  return (
    <CommonListLayout
      pageClassName="staffPage__page"
      mainAreaClassName="staffPage__mainArea"
      contentClassName="staffPage__content"
      headerTitle="Staff"
      outsideMainArea={
        <>
          {isModalOpen && (
            <div
              tabIndex={-1}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  handleCloseModal();
                }
              }}
            >
              <CreateStaffModal
                onClose={handleCloseModal}
                isEditMode={modalMode === "edit"}
                editStaffData={selectedStaff}
                currentPage={activePage}
                rowsPerPage={rowsPerPage}
                search={search}
              />
            </div>
          )}

          {isDeleteModalOpen && (
            <div
              tabIndex={-1}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  handleCloseDeleteModal();
                }
              }}
            >
              <DeleteConfirmModal
                onClose={handleCloseDeleteModal}
                itemName={deleteStaffName}
                onDelete={handleDeleteStaff}
              />
            </div>
          )}
        </>
      }
    >
      <CommonPageHeader
        containerClassName="staffPage__topRow"
        title="Staff"
        titleClassName="staffPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
        breadcrumb={
          <div className="staffPage__breadcrumb">
              <Link to="/dashboard"><span style={{color:"#9a9ca8"}}>Dashboard</span></Link>
            <span>-</span>
            <span className="staffPage__breadcrumbActive">Staff</span>
          </div>
        }
        actions={
          canCreate ? (
            <button
              type="button"
              className="staffPage__createButton"
              onClick={handleCreateClick}
            >
              <FaPlus />
              Create Staff
            </button>
          ) : null
        }
      />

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
            onChange={(e) => {
              setSearchTerm(e.target.value);
            }}
          />
        </div>

        <div className="staffPage__tableWrapper">
          <CommonTable
            columns={staffTableColumns}
            data={staff}
            rowKey="_id"
            loading={loading}
            loadingMessage="Loading staff..."
            error={error}
            errorMessage="Failed to load staff."
            emptyMessage="No staff found."
            tableClassName="staffPage__table"
            thContentClassName="staffPage__thContent"
            sortIconClassName="staffPage__sortIcon"
          />
        </div>
        {/* pagination */}
        <CommonPagination
          currentPage={currentPage}
          totalPages={totalPages}
          rangeStart={totalEntries === 0 ? 0 : startIndex + 1}
          rangeEnd={endIndex}
          totalItems={totalEntries}
          showControls={totalEntries > rowsPerPage}
          onPageSelect={(page) => setActivePage(page)}
          onPrevious={goToPreviousPage}
          onNext={goToNextPage}
          prevDisabled={currentPage === 1}
          nextDisabled={currentPage === totalPages}
        />
      </div>
    </CommonListLayout>
  );
}
