
"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  Loader2,
  ShoppingBag,
  CreditCard,
  Package,
  Info,
  BellOff,
} from "lucide-react";

type Notification = {
  _id?: string;
  id: string;
  title: string;
  message: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
};

function getIcon(type?: string) {
  switch (type?.toUpperCase()) {
    case "ORDER":
    case "SALE":
      return <ShoppingBag size={19} />;
    case "PAYMENT":
      return <CreditCard size={19} />;
    case "PRODUCT":
    case "STOCK":
      return <Package size={19} />;
    default:
      return <Info size={19} />;
  }
}

export default function ClientNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [busyId, setBusyId] = useState("");

  async function fetchNotifications() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/notifications", {
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        window.location.href =
          "/login?returnUrl=%2Fclient%2Fnotifications";
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Unable to load notifications."
        );
      }

      const result = Array.isArray(data)
        ? data
        : data.notifications || [];

      setNotifications(
        result.map((item: Notification) => ({
          ...item,
          id: item.id || item._id || "",
        }))
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchNotifications();
  }, []);

  async function markAsRead(id: string) {
    setBusyId(id);
    setError("");

    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to update notification.");
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, isRead: true } : item
        )
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId("");
    }
  }

  async function markAllAsRead() {
    setBusyId("all");
    setError("");

    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to update notifications.");
      }

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId("");
    }
  }

  async function deleteNotification(id: string) {
    if (!window.confirm("Are you sure you want to delete this notification?")) {
      return;
    }

    setBusyId(id);
    setError("");

    try {
      const response = await fetch(`/api/notifications/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to delete notification.");
      }

      setNotifications((current) =>
        current.filter((item) => item.id !== id)
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId("");
    }
  }

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const filteredNotifications = notifications.filter((item) => {
    if (filter === "UNREAD") return !item.isRead;
    if (filter === "READ") return item.isRead;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#D9A441]">
              Your Account
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#101D35]">
              Notifications
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Stay updated about your orders and account.
            </p>
          </div>

          <button
            onClick={() => void fetchNotifications()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#101D35] hover:bg-slate-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Bell size={21} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Total Notifications</p>
                <p className="text-2xl font-bold text-[#101D35]">
                  {notifications.length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Bell size={21} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Unread Notifications</p>
                <p className="text-2xl font-bold text-[#101D35]">
                  {unreadCount}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {["ALL", "UNREAD", "READ"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold ${
                  filter === item
                    ? "bg-[#101D35] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item === "ALL" ? "All" : item === "UNREAD" ? "Unread" : "Read"}
              </button>
            ))}
          </div>

          {unreadCount > 0 && (
            <button
              onClick={() => void markAllAsRead()}
              disabled={busyId === "all"}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#101D35] hover:text-[#D9A441] disabled:opacity-50"
            >
              <CheckCheck size={17} />
              Mark all as read
            </button>
          )}
        </div>

        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#101D35]" />
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <BellOff size={28} className="text-slate-400" />
            </div>
            <h2 className="mt-5 text-xl font-bold text-[#101D35]">
              No notifications
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {filter === "UNREAD"
                ? "You have read all your notifications."
                : "Your notifications will appear here when there are updates."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white p-5 transition ${
                  item.isRead
                    ? "border-slate-200"
                    : "border-[#D9A441]/50 shadow-sm"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    item.isRead
                      ? "bg-slate-100 text-slate-500"
                      : "bg-amber-50 text-[#D9A441]"
                  }`}>
                    {getIcon(item.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-[#101D35]">
                        {item.title}
                      </h3>
                      {!item.isRead && (
                        <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">
                          NEW
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {item.message}
                    </p>

                    <p className="mt-3 text-xs text-slate-400">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString()
                        : "Date unavailable"}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-4">
                      {!item.isRead && (
                        <button
                          onClick={() => void markAsRead(item.id)}
                          disabled={busyId === item.id}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101D35] hover:text-[#D9A441] disabled:opacity-50"
                        >
                          <Check size={15} />
                          Mark as read
                        </button>
                      )}

                      <button
                        onClick={() => void deleteNotification(item.id)}
                        disabled={busyId === item.id}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
