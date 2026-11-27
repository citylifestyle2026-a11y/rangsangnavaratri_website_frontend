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
import CreatePermissionModal from "../Components/CreatePermissionModal";
import DeletePermissionModal from "../Components/DeletePermissionModal";
import {
  getPermissionsApi,
  deletePermissionApi,
  deletePermissionsApi,
} from "../services/permissionService";
import { getApiErrorMessage } from "../utilits/apiError";
import { showError, showSuccess } from "../utilits/toast";
import { formatDateTime } from "../utilits/DateFormat";
import "../assets/CSS/User.css";
import "../assets/CSS/ManagePages.css";

const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50, 100].map((n) => ({
  value: n,
  label: String(n),
}));

export default function Permission() {
  // ---------- list state ----------
  const [permissions, setPermissions] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activePage, setActivePage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [search, setSearch] = useState("");

  // ---------- selection + modals ----------
  const [selectedIds, setSelectedIds] = useState([]);
  const [formModal, setFormModal] = useState(null); // { permission|null }
  const [deleteTarget, setDeleteTarget] = useState(null); // permission | { bulk:true }
  const [deleting, setDeleting] = useState(false);

  // Search waits half a second after the person stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm.trim());
      setActivePage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadPermissions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getPermissionsApi({ page: activePage, limit: rowsPerPage, search });
      setPermissions(res.permissions || []);
      setTotal(res.total || 0);
      setTotalPages(Math.max(1, res.totalPages || 1));
    } catch (err) {
      setPermissions([]);
      setError(getApiErrorMessage(err, "Failed to load permissions."));
    } finally {
      setLoading(false);
    }
  }, [activePage, rowsPerPage, search]);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  // A page/search change shows different rows, so the old ticks no longer apply
  useEffect(() => {
    setSelectedIds([]);
  }, [activePage, rowsPerPage, search]);

  // ---------- selection ----------
  const allOnPageSelected =
    permissions.length > 0 && permissions.every((r) => selectedIds.includes(r._id));

  const toggleAll = () => {
    setSelectedIds(allOnPageSelected ? [] : permissions.map((r) => r._id));
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // ---------- delete ----------
  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = deleteTarget.bulk
        ? await deletePermissionsApi(selectedIds)
        : await deletePermissionApi(deleteTarget._id);
      showSuccess(res?.message || "Deleted successfully.");
      setDeleteTarget(null);
      setSelectedIds([]);
      // If the last row of a later page was removed, step back one page
      if (permissions.length === (deleteTarget.bulk ? selectedIds.length : 1) && activePage > 1) {
        setActivePage((p) => p - 1);
      } else {
        loadPermissions();
      }
    } catch (err) {
      showError(getApiErrorMessage(err, "Failed to delete."));
    } finally {
      setDeleting(false);
    }
  };

  // ---------- table ----------
  const columns = useMemo(
    () => [
      {
        key: "select",
        sortable: false,
        headerClassName: "manage__checkCell",
        cellClassName: "manage__checkCell",
        label: (
          <input
            type="checkbox"
            className="manage__checkbox"
            aria-label="Select all permissions on this page"
            checked={allOnPageSelected}
            onChange={toggleAll}
          />
        ),
        render: (permission) => (
          <input
            type="checkbox"
            className="manage__checkbox"
            aria-label={`Select ${permission.name}`}
            checked={selectedIds.includes(permission._id)}
            onChange={() => toggleOne(permission._id)}
          />
        ),
      },
      {
        key: "name",
        label: "Name",
        render: (permission) => <span className="manage__name">{permission.name}</span>,
      },
      { key: "guard", label: "Guard", render: (permission) => permission.guard || "web" },
      { key: "created", label: "Created", render: (permission) => formatDateTime(permission.createdAt) },
      { key: "updated", label: "Updated", render: (permission) => formatDateTime(permission.updatedAt) },
      {
        key: "action",
        label: "Action",
        sortable: false,
        headerClassName: "manage__actionCell",
        cellClassName: "manage__actionCell",
        render: (permission) => (
          <RowActionMenu
            onEdit={() => setFormModal({ permission })}
            onDelete={() => setDeleteTarget(permission)}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [permissions, selectedIds, allOnPageSelected]
  );

  const rangeStart = total === 0 ? 0 : (activePage - 1) * rowsPerPage + 1;
  const rangeEnd = Math.min(activePage * rowsPerPage, total);

  return (
    <CommonListLayout
      pageClassName="userPage__page"
      mainAreaClassName="userPage__mainArea"
      contentClassName="userPage__content"
      headerTitle="Permission"
      outsideMainArea={
        <>
          {formModal && (
            <CreatePermissionModal
              selectedPermission={formModal.permission}
              isEditMode={Boolean(formModal.permission)}
              onClose={() => setFormModal(null)}
              onSaved={() => {
                setFormModal(null);
                loadPermissions();
              }}
            />
          )}

          {deleteTarget && (
            <DeletePermissionModal
              permissionName={
                deleteTarget.bulk
                  ? `${selectedIds.length} selected permission${selectedIds.length > 1 ? "s" : ""}`
                  : deleteTarget.name
              }
              deleting={deleting}
              onClose={() => setDeleteTarget(null)}
              onConfirm={handleDeleteConfirm}
            />
          )}
        </>
      }
    >
      <CommonPageHeader
        containerClassName="userPage__topRow"
        title="Permission"
        titleClassName="userPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
        breadcrumb={
          <div className="userPage__breadcrumb">
            <Link to="/dashboard">
              <span style={{ color: "#9a9ca8" }}>Dashboard</span>
            </Link>
            <span>-</span>
            <span className="userPage__breadcrumbActive">Permission</span>
          </div>
        }
        actions={
          selectedIds.length > 0 ? (
            <button
              type="button"
              className="userPage__createButton"
              onClick={() => setDeleteTarget({ bulk: true })}
            >
              Delete Selected
            </button>
          ) : (
            <button
              type="button"
              className="userPage__createButton"
              onClick={() => setFormModal({ permission: null })}
            >
              <FaPlus />
              Create Permission
            </button>
          )
        }
      />

      <div className="userPage__tableCard appCard">
        <div className="userPage__tableControls">
          <CommonSelect
            className="userPage__rowsSelect"
            value={rowsPerPage}
            onChange={(e) => {
              setRowsPerPage(Number(e.target.value));
              setActivePage(1);
            }}
            options={ROWS_PER_PAGE_OPTIONS}
          />

          <CommonSearch
            containerClassName="userPage__searchBox"
            inputClassName="userPage__searchInput"
            icon={<FaSearch />}
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="userPage__tableWrapper">
          <CommonTable
            columns={columns}
            data={permissions}
            rowKey="_id"
            loading={loading}
            loadingMessage="Loading permissions..."
            error={error}
            emptyMessage="No permissions found."
            tableClassName="userPage__table"
            thContentClassName="userPage__thContent"
            sortIconClassName="userPage__sortIcon"
          />
        </div>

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
