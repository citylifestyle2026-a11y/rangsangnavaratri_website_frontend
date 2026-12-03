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
import CreateRoleModal from "../Components/CreateRoleModal";
import PermissionModal from "../Components/PermissionModal";
import DeleteRoleModal from "../Components/DeleteRoleModal";
import usePermissions from "../hooks/usePermissions";
import { getRolesApi, deleteRoleApi, deleteRolesApi } from "../services/roleService";
import { getApiErrorMessage } from "../utilits/apiError";
import { showError } from "../utilits/toast";
import { showSuccessDialog } from "../utilits/alerts";
import { formatDateTime } from "../utilits/DateFormat";
import "../assets/CSS/Staff.css";
import "../assets/CSS/ManagePages.css";

const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50, 100].map((n) => ({
  value: n,
  label: String(n),
}));

export default function Role() {
  // What this person's role allows on this page (Admin: everything).
  const { can } = usePermissions();
  const canCreate = can("create role");
  const canUpdate = can("update role");
  const canDelete = can("delete role");

  // ---------- list state ----------
  const [roles, setRoles] = useState([]);
  const [totalPermissions, setTotalPermissions] = useState(0);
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
  const [formModal, setFormModal] = useState(null); // { role|null }
  const [permissionModalRole, setPermissionModalRole] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // role | { bulk:true }
  const [deleting, setDeleting] = useState(false);

  // Search waits half a second after the person stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm.trim());
      setActivePage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getRolesApi({ page: activePage, limit: rowsPerPage, search });
      setRoles(res.roles || []);
      setTotalPermissions(res.totalPermissions || 0);
      setTotal(res.total || 0);
      setTotalPages(Math.max(1, res.totalPages || 1));
    } catch (err) {
      setRoles([]);
      setError(getApiErrorMessage(err, "Failed to load roles."));
    } finally {
      setLoading(false);
    }
  }, [activePage, rowsPerPage, search]);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  // A page/search change shows different rows, so the old ticks no longer apply
  useEffect(() => {
    setSelectedIds([]);
  }, [activePage, rowsPerPage, search]);

  // ---------- selection ----------
  const allOnPageSelected =
    roles.length > 0 && roles.every((r) => selectedIds.includes(r._id));

  const toggleAll = () => {
    setSelectedIds(allOnPageSelected ? [] : roles.map((r) => r._id));
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // ---------- delete ----------
  const handleDeleteConfirm = async () => {
    if (!canDelete || !deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const label = deleteTarget.bulk
        ? `${selectedIds.length} role${selectedIds.length > 1 ? "s" : ""}`
        : deleteTarget.name;

      if (deleteTarget.bulk) {
        await deleteRolesApi(selectedIds);
      } else {
        await deleteRoleApi(deleteTarget._id);
      }
      showSuccessDialog(label, "deleted successfully.");
      setDeleteTarget(null);
      setSelectedIds([]);
      // If the last row of a later page was removed, step back one page
      if (roles.length === (deleteTarget.bulk ? selectedIds.length : 1) && activePage > 1) {
        setActivePage((p) => p - 1);
      } else {
        loadRoles();
      }
    } catch (err) {
      showError(getApiErrorMessage(err, "Failed to delete."));
    } finally {
      setDeleting(false);
    }
  };

  // Shown in the delete dialog when people still hold the role being deleted
  const deleteWarning = () => {
    if (!deleteTarget) return "";

    const count = deleteTarget.bulk
      ? roles
          .filter((r) => selectedIds.includes(r._id))
          .reduce((sum, r) => sum + (r.userCount || 0), 0)
      : deleteTarget.userCount || 0;

    if (count === 0) return "";

    return `${count} staff member${count > 1 ? "s have" : " has"} this role. They keep their account but lose its access until you give them another role.`;
  };

  const permissionLabel = (role) => {
    const count = role.permissions?.length || 0;
    if (totalPermissions > 0 && count === totalPermissions) return "All Permission";
    return `${count} Permission`;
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
            aria-label="Select all roles on this page"
            checked={allOnPageSelected}
            onChange={toggleAll}
          />
        ),
        render: (role) => (
          <input
            type="checkbox"
            className="manage__checkbox"
            aria-label={`Select ${role.name}`}
            checked={selectedIds.includes(role._id)}
            onChange={() => toggleOne(role._id)}
          />
        ),
      },
      {
        key: "name",
        label: "Name",
        render: (role) => <span className="manage__name">{role.name}</span>,
      },
      { key: "guard", label: "Guard", render: (role) => role.guard || "web" },
      {
        key: "permission",
        label: "Permission",
        sortable: false,
        render: (role) => (
          <button
            type="button"
            className="manage__link"
            onClick={() => setPermissionModalRole(role)}
          >
            {permissionLabel(role)}
          </button>
        ),
      },
      { key: "created", label: "Created", render: (role) => formatDateTime(role.createdAt) },
      { key: "updated", label: "Updated", render: (role) => formatDateTime(role.updatedAt) },
      {
        key: "action",
        label: "Action",
        sortable: false,
        headerClassName: "manage__actionCell",
        cellClassName: "manage__actionCell",
        render: (role) => (
          <RowActionMenu
            canEdit={canUpdate}
            canDelete={canDelete}
            onEdit={() => setFormModal({ role })}
            onDelete={() => setDeleteTarget(role)}
          />
        ),
      },
    ]
      // Hide the checkbox column without "delete role", and the Action
      // column when there is nothing to do in it.
      .filter((col) => (col.key !== "select" || canDelete) && (col.key !== "action" || canUpdate || canDelete)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roles, selectedIds, allOnPageSelected, totalPermissions, canUpdate, canDelete]
  );

  const rangeStart = total === 0 ? 0 : (activePage - 1) * rowsPerPage + 1;
  const rangeEnd = Math.min(activePage * rowsPerPage, total);

  return (
    <CommonListLayout
      pageClassName="staffPage__page"
      mainAreaClassName="staffPage__mainArea"
      contentClassName="staffPage__content"
      headerTitle="Role"
      outsideMainArea={
        <>
          {formModal && (formModal.role ? canUpdate : canCreate) && (
            <CreateRoleModal
              selectedRole={formModal.role}
              isEditMode={Boolean(formModal.role)}
              onClose={() => setFormModal(null)}
              onSaved={({ name, isEdit }) => {
                setFormModal(null);
                loadRoles();
                showSuccessDialog(name, isEdit ? "updated successfully." : "created successfully.");
              }}
            />
          )}

          {permissionModalRole && (
            <PermissionModal
              role={permissionModalRole}
              isAll={permissionLabel(permissionModalRole) === "All Permission"}
              onClose={() => setPermissionModalRole(null)}
            />
          )}

          {deleteTarget && canDelete && (
            <DeleteRoleModal
              roleName={
                deleteTarget.bulk
                  ? `${selectedIds.length} selected role${selectedIds.length > 1 ? "s" : ""}`
                  : deleteTarget.name
              }
              warning={deleteWarning()}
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
        title="Role"
        titleClassName="staffPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
        breadcrumb={
          <div className="staffPage__breadcrumb">
            <Link to="/dashboard">
              <span style={{ color: "#9a9ca8" }}>Dashboard</span>
            </Link>
            <span>-</span>
            <span className="staffPage__breadcrumbActive">Role</span>
          </div>
        }
        actions={
          selectedIds.length > 0 && canDelete ? (
            <button
              type="button"
              className="staffPage__createButton"
              onClick={() => setDeleteTarget({ bulk: true })}
            >
              Delete Selected
            </button>
          ) : canCreate ? (
            <button
              type="button"
              className="staffPage__createButton"
              onClick={() => setFormModal({ role: null })}
            >
              <FaPlus />
              Create Role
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
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="staffPage__tableWrapper">
          <CommonTable
            columns={columns}
            data={roles}
            rowKey="_id"
            loading={loading}
            loadingMessage="Loading roles..."
            error={error}
            emptyMessage="No roles found."
            tableClassName="staffPage__table"
            thContentClassName="staffPage__thContent"
            sortIconClassName="staffPage__sortIcon"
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
