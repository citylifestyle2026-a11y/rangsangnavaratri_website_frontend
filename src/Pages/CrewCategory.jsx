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
import CreateCrewCategoryModal from "../Components/CreateCrewCategoryModal";
import DeleteRoleModal from "../Components/DeleteRoleModal";
import usePermissions from "../hooks/usePermissions";
import { getCrewCategoriesApi, deleteCrewCategoryApi } from "../services/crewCategoryService";
import { getApiErrorMessage } from "../utilits/apiError";
import { showError } from "../utilits/toast";
import { showSuccessDialog } from "../utilits/alerts";
import { formatDate } from "../utilits/DateFormat";
import "../assets/CSS/Staff.css";
import "../assets/CSS/ManagePages.css";
import "../assets/CSS/Crew.css";

const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50, 100].map((n) => ({ value: n, label: String(n) }));

export default function CrewCategory() {
  const { can } = usePermissions();
  const canCreate = can("create crewCategory");
  const canUpdate = can("update crewCategory");
  const canDelete = can("delete crewCategory");

  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activePage, setActivePage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [search, setSearch] = useState("");

  const [formModal, setFormModal] = useState(null); // { category|null }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchTerm.trim());
      setActivePage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCrewCategoriesApi({ page: activePage, limit: rowsPerPage, search });
      setCategories(res.categories || []);
      setTotal(res.total || 0);
      setTotalPages(Math.max(1, res.totalPages || 1));
    } catch (err) {
      setCategories([]);
      setError(getApiErrorMessage(err, "Failed to load Crew Categories."));
    } finally {
      setLoading(false);
    }
  }, [activePage, rowsPerPage, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteCrewCategoryApi(deleteTarget._id);
      showSuccessDialog(deleteTarget.name, "deleted successfully.");
      setDeleteTarget(null);
      if (categories.length === 1 && activePage > 1) setActivePage((p) => p - 1);
      else load();
    } catch (err) {
      showError(getApiErrorMessage(err, "Failed to delete."));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () =>
      [
        {
          key: "name",
          label: "Name",
          sortable: false,
          render: (c) => <strong>{c.name}</strong>,
        },
        { key: "description", label: "Description", sortable: false, render: (c) => c.description || "-" },
        { key: "crewCount", label: "Crew Members", sortable: false, render: (c) => c.crewCount || 0 },
        { key: "createdAt", label: "Created", sortable: false, render: (c) => formatDate(c.createdAt) },
        {
          key: "action",
          label: "Actions",
          sortable: false,
          render: (c) => (
            <RowActionMenu
              canEdit={canUpdate}
              canDelete={canDelete}
              onEdit={() => setFormModal({ category: c })}
              onDelete={() => setDeleteTarget(c)}
            />
          ),
        },
      ].filter((col) => col.key !== "action" || canUpdate || canDelete),
    [canUpdate, canDelete]
  );

  const rangeStart = total === 0 ? 0 : (activePage - 1) * rowsPerPage + 1;
  const rangeEnd = Math.min(activePage * rowsPerPage, total);

  return (
    <CommonListLayout
      pageClassName="staffPage__page"
      mainAreaClassName="staffPage__mainArea"
      contentClassName="staffPage__content"
      headerTitle="Crew Category"
      outsideMainArea={
        <>
          {formModal && (
            <CreateCrewCategoryModal
              selectedCategory={formModal.category}
              isEditMode={Boolean(formModal.category)}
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
              title="Delete Crew Category"
              roleName={deleteTarget.name}
              warning={
                deleteTarget.crewCount > 0
                  ? `${deleteTarget.crewCount} crew member${deleteTarget.crewCount > 1 ? "s use" : " uses"} this category, so it cannot be deleted until they are moved.`
                  : ""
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
        containerClassName="staffPage__topRow"
        title="Crew Category"
        titleClassName="staffPage__pageTitle"
        titleStyle={{ textAlign: "start", display: "block" }}
        breadcrumb={
          <div className="staffPage__breadcrumb">
            <Link to="/dashboard">
              <span style={{ color: "#9a9ca8" }}>Dashboard</span>
            </Link>
            <span>-</span>
            <span className="staffPage__breadcrumbActive">Crew Category</span>
          </div>
        }
        actions={
          canCreate ? (
            <button type="button" className="staffPage__createButton" onClick={() => setFormModal({ category: null })}>
              <FaPlus />
              Create Category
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
            data={categories}
            rowKey="_id"
            loading={loading}
            loadingMessage="Loading crew categories..."
            error={error}
            emptyMessage="No crew categories found."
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
