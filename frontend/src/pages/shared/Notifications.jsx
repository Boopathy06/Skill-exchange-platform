import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Button, Card, EmptyState, PageLoader } from "../../components/common/UI";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../services/notificationService";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";
import { formatRelativeTime } from "../../utils/formatters";

export default function Notifications() {
  const { setUnreadNotifications, latestNotification } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const res = await listNotifications(50);
      setItems(res?.data?.notifications || []);
      setUnreadNotifications(res?.data?.unreadCount || 0);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (latestNotification?._id) {
      setItems((prev) =>
        prev.some((n) => n._id === latestNotification._id)
          ? prev
          : [latestNotification, ...prev]
      );
    }
  }, [latestNotification]);

  const handleMarkRead = async (n) => {
    if (!n.isRead) {
      try {
        const res = await markNotificationRead(n._id);
        setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
        setUnreadNotifications(res.data.unreadCount);
      } catch {
        // ignore
      }
    }
    if (n.link) {
      navigate(n.link);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
      setUnreadNotifications(0);
      toast.success("All notifications marked as read.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await deleteNotification(id);
      setItems((prev) => prev.filter((x) => x._id !== id));
      setUnreadNotifications(res.data.unreadCount);
      toast.success("Notification removed.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Notifications"
      subtitle="Stay updated on exchange requests, sessions, messages, and reviews."
      actions={
        items.some((i) => !i.isRead) && (
          <Button variant="secondary" size="sm" onClick={handleMarkAll}>
            <CheckCheck className="w-4 h-4" /> Mark all as read
          </Button>
        )
      }
    >
      {loading ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="Notifications for new requests, accepted swaps, session reminders, and messages will appear here."
          />
        </Card>
      ) : (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {items.map((n) => (
            <div
              key={n._id}
              onClick={() => handleMarkRead(n)}
              className={`p-4 sm:p-5 flex items-start gap-4 cursor-pointer transition hover:bg-slate-50 ${
                !n.isRead ? "bg-[#174F48]/[0.03]" : "bg-white"
              }`}
            >
              <div
                className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                  !n.isRead ? "bg-[#FF6B1A]" : "bg-slate-200"
                }`}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-sm ${!n.isRead ? "font-bold text-[#1E293B]" : "font-semibold text-[#475569]"}`}>
                    {n.title}
                  </p>
                  <span className="text-[11px] text-[#64748B] shrink-0">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{n.message}</p>
              </div>
              <button
                type="button"
                onClick={(e) => handleDelete(e, n._id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                aria-label="Delete notification"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </Card>
      )}
    </DashboardLayout>
  );
}

