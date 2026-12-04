import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import customerApi from "../api/customerApi";
import SiteHeader from "../Components/Home/SiteHeader";
import { showError, showSuccess } from "../utilits/toast";
import "../assets/CSS/CustomerNotifications.css";

const typeLabels = {
  "ticket-booking": "Ticket booking",
  "ticket-transfer": "Ticket transfer",
  "ticket-cancel": "Ticket cancellation",
  "event-update": "Event update",
  coupon: "Coupon",
  update: "Update",
};

const isMobileVerificationError = (error) =>
  error.response?.status === 403 && /verify your mobile number/i.test(error.response?.data?.message || "");

export default function CustomerNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await customerApi.get("/customer/notifications", {
        params: { page, limit: 10, status: status === "all" ? undefined : status },
      });
      setNotifications(data.notifications || []);
      setPagination(data.pagination);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      if (!isMobileVerificationError(error)) {
        showError(error.response?.data?.message || "Unable to load notifications.");
      }
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    const timer = setTimeout(loadNotifications, 0);
    return () => clearTimeout(timer);
  }, [loadNotifications]);

  const markRead = async (id) => {
    setBusy(true);
    try {
      await customerApi.patch(`/customer/notifications/${id}/read`);
      await loadNotifications();
      window.dispatchEvent(new Event("customer-notifications-changed"));
    } catch (error) {
      if (!isMobileVerificationError(error)) {
        showError(error.response?.data?.message || "Unable to mark notification as read.");
      }
    } finally {
      setBusy(false);
    }
  };

  const markAllRead = async () => {
    setBusy(true);
    try {
      await customerApi.patch("/customer/notifications/read-all");
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
      window.dispatchEvent(new Event("customer-notifications-changed"));
      showSuccess("All notifications marked as read");
    } catch (error) {
      if (!isMobileVerificationError(error)) {
        showError(error.response?.data?.message || "Unable to mark notifications as read.");
      }
    } finally {
      setBusy(false);
    }
  };

  const copyCoupon = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      showSuccess("Coupon code copied");
    } catch {
      showError("Could not copy coupon code. Please copy it manually.");
    }
  };

  const changeStatus = (nextStatus) => {
    if (nextStatus === status) return;
    setLoading(true);
    setStatus(nextStatus);
    setPage(1);
  };

  const changePage = (nextPage) => {
    setLoading(true);
    setPage(nextPage);
  };

  return (
    <div className="publicSite customerAccount">
      <SiteHeader homeTheme />
      <main className="customerNotifications">
        <div className="customerNotifications__heading">
          <div>
            <h1>Notifications</h1>
            <p>Ticket updates, event news, offers and coupons.</p>
          </div>
          {unreadCount > 0 && <button type="button" className="notificationsMarkAll" disabled={busy} onClick={markAllRead}>Mark all as read</button>}
        </div>

        <div className="notificationsTabs" role="tablist" aria-label="Notification filter">
          {[["all", "All"], ["unread", `Unread (${unreadCount})`], ["read", "Read"]].map(([value, label]) => (
            <button type="button" role="tab" aria-selected={status === value} className={status === value ? "notificationsTabActive" : ""} key={value} onClick={() => changeStatus(value)}>{label}</button>
          ))}
        </div>

        {loading ? (
          <div className="notificationsLoading" role="status">Loading notifications...</div>
        ) : notifications.length ? (
          <div className="notificationsList">
            {notifications.map((item) => (
              <article className={`notificationCard ${item.readAt ? "notificationCardRead" : "notificationCardUnread"}`} key={item._id}>
                <div className="notificationCard__top">
                  <span className="notificationType">{typeLabels[item.type] || "Notification"}</span>
                  <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
                </div>
                <h2>{item.title}</h2>
                <p>{item.message}</p>
                {item.couponCode && (
                  <div className="notificationCoupon">
                    <strong>Coupon code: {item.couponCode}</strong>
                    <button type="button" onClick={() => copyCoupon(item.couponCode)}>Copy code</button>
                  </div>
                )}
                {!item.readAt && <button type="button" className="notificationMarkRead" disabled={busy} onClick={() => markRead(item._id)}>Mark as read</button>}
              </article>
            ))}
          </div>
        ) : (
          <div className="notificationsEmpty">
            <h2>No notifications here</h2>
            <p>New booking updates, event announcements and offers will appear here.</p>
            <Link to="/home">Back to Home</Link>
          </div>
        )}

        {pagination?.totalPages > 1 && (
          <div className="notificationsPagination">
            <button type="button" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</button>
            <span>Page {page} of {pagination.totalPages}</span>
            <button type="button" disabled={page >= pagination.totalPages} onClick={() => changePage(page + 1)}>Next</button>
          </div>
        )}
      </main>
    </div>
  );
}
