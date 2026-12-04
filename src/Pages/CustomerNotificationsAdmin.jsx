import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import CommonListLayout from "../Components/CommonListLayout";
import CommonPageHeader from "../Components/CommonPageHeader";
import { showError, showSuccess } from "../utilits/toast";
import "../assets/CSS/CustomerNotificationsAdmin.css";

export default function CustomerNotificationsAdmin() {
  const [type, setType] = useState("update");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [search, setSearch] = useState("");
  const [recipients, setRecipients] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loadingRecipients, setLoadingRecipients] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadRecipients = useCallback(async () => {
    setLoadingRecipients(true);
    try {
      const { data } = await api.get("/customer/admin/notifications/recipients", {
        params: { page, limit: 50, search: search.trim() || undefined },
      });
      setRecipients(data.customers || []);
      setPagination(data.pagination);
    } catch (error) {
      showError(error.response?.data?.message || "Unable to load customers.");
    } finally {
      setLoadingRecipients(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(loadRecipients, 300);
    return () => clearTimeout(timer);
  }, [loadRecipients]);

  const toggleRecipient = (id) => {
    setSelectedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  };

  const toggleVisibleRecipients = () => {
    const visibleIds = recipients.map((customer) => customer._id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds((current) => allSelected
      ? current.filter((id) => !visibleIds.includes(id))
      : [...new Set([...current, ...visibleIds])]);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!selectedIds.length) return showError("Select at least one customer.");
    if (!title.trim() || !message.trim()) return showError("Enter a title and message.");
    if (type === "coupon" && !couponCode.trim()) return showError("Enter a coupon code.");

    setSubmitting(true);
    try {
      const { data } = await api.post("/customer/admin/notifications", {
        type,
        title: title.trim(),
        message: message.trim(),
        couponCode: type === "coupon" ? couponCode.trim() : "",
        customerIds: selectedIds,
      });
      showSuccess(`Notification sent to ${data.sentCount} customer${data.sentCount === 1 ? "" : "s"}`);
      setTitle("");
      setMessage("");
      setCouponCode("");
      setSelectedIds([]);
    } catch (error) {
      showError(error.response?.data?.message || "Unable to send notification.");
    } finally {
      setSubmitting(false);
    }
  };

  const allVisibleSelected = recipients.length > 0 && recipients.every((customer) => selectedIds.includes(customer._id));

  return (
    <CommonListLayout
      pageClassName="customerNotificationsAdmin__page"
      mainAreaClassName="customerNotificationsAdmin__main"
      contentClassName="customerNotificationsAdmin__content"
      headerTitle="Customer Notifications"
    >
      <CommonPageHeader
        containerClassName="customerNotificationsAdmin__header"
        title="Customer Notifications"
        titleClassName="customerNotificationsAdmin__title"
        breadcrumb={<div className="customerNotificationsAdmin__breadcrumb"><Link to="/dashboard">Dashboard</Link><span>-</span><Link to="/admin">Admin</Link><span>-</span><span>Customer Notifications</span></div>}
      />
      <form className="customerNotificationForm appCard" onSubmit={submit}>
        <h2>Create a customer update</h2>
        <label>Notification type
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option value="update">New update</option>
            <option value="coupon">Coupon offer</option>
          </select>
        </label>
        <label>Title<input maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
        <label>Message<textarea rows={4} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} required /></label>
        {type === "coupon" && <label>Coupon code<input maxLength={40} value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} required /></label>}

        <section className="notificationRecipients" aria-label="Select customers">
          <div className="notificationRecipients__heading">
            <div><h3>Send to selected customers</h3><span>{selectedIds.length} selected</span></div>
            <button type="button" onClick={toggleVisibleRecipients} disabled={!recipients.length}>{allVisibleSelected ? "Unselect visible" : "Select visible"}</button>
          </div>
          <label className="notificationRecipientSearch">Search customers<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Name, mobile or email" /></label>
          {loadingRecipients ? <p>Loading customers...</p> : recipients.length ? (
            <div className="notificationRecipientList">
              {recipients.map((customer) => (
                <label key={customer._id} className="notificationRecipient">
                  <input type="checkbox" checked={selectedIds.includes(customer._id)} onChange={() => toggleRecipient(customer._id)} />
                  <span><strong>{customer.name}</strong><small>{customer.mobile}{customer.email ? ` · ${customer.email}` : ""}</small></span>
                </label>
              ))}
            </div>
          ) : <p>No active customers found.</p>}
          {pagination?.totalPages > 1 && <div className="notificationRecipientPages"><button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><span>Page {page} / {pagination.totalPages}</span><button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</button></div>}
        </section>
        <button className="customerNotificationSend" type="submit" disabled={submitting || loadingRecipients}>{submitting ? "Sending..." : "Send notification"}</button>
      </form>
    </CommonListLayout>
  );
}
