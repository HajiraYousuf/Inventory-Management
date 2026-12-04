"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  Search,
  AlertTriangle,
  Info,
  Package,
  CreditCard,
  ShoppingCart,
  Truck,
  BellRing,
} from "lucide-react";

interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

type FilterType = "ALL" | "UNREAD" | "READ";

function getNotificationIcon(type: string) {
  switch (type.toUpperCase()) {
    case "LOW_STOCK":
    case "STOCK":
      return Package;
    case "PAYMENT":
      return CreditCard;
    case "SALE":
    case "ORDER":
      return ShoppingCart;
    case "PURCHASE":
      return Truck;
    case "WARNING":
      return AlertTriangle;
    default:
      return Info;
  }
}

function getNotificationStyle(type: string) {
  switch (type.toUpperCase()) {
    case "LOW_STOCK":
    case "STOCK":
    case "WARNING":
      return "bg-amber-50 text-amber-700";
    case "PAYMENT":
      return "bg-green-50 text-green-700";
    case "SALE":
    case "ORDER":
      return "bg-purple-50 text-purple-700";
    case "PURCHASE":
      return "bg-blue-50 text-blue-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchNotifications = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch("/api/notifications", {
        method: "GET",
        cache: "no-store",
      });

      const result: {
        notifications?: NotificationItem[];
        unreadCount?: number;
        message?: string;
      } = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load notifications");
      }

      setNotifications(result.notifications ?? []);
      setUnreadCount(result.unreadCount ?? 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      const matchesFilter =
        filter === "ALL" ||
        (filter === "UNREAD" && !notification.isRead) ||
        (filter === "READ" && notification.isRead);

      const searchText = search.toLowerCase();

      const matchesSearch =
        notification.title.toLowerCase().includes(searchText) ||
        notification.message.toLowerCase().includes(searchText) ||
        notification.type.toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [notifications, filter, search]);

  const markAsRead = async (id: string) => {
    try {
      setActionId(id);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/notifications/${id}`, {
        method: "PATCH",
      });

      const result: { message?: string } = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not update notification");
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, isRead: true } : item
        )
      );

      setUnreadCount((current) => Math.max(0, current - 1));
      setSuccess("Notification marked as read.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setActionId(null);
    }
  };

  const markAllAsRead = async () => {
    try {
      setActionId("all");
      setError("");
      setSuccess("");

      const response = await fetch("/api/notifications", {
        method: "PATCH",
      });

      const result: { message?: string } = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not update notifications");
      }

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
      setSuccess("All notifications marked as read.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setActionId(null);
    }
  };

  const deleteNotification = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    try {
      setActionId(id);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/notifications/${id}`, {
        method: "DELETE",
      });

      const result: { message?: string } = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not delete notification");
      }

      const deleted = notifications.find((item) => item.id === id);

      setNotifications((current) =>
        current.filter((item) => item.id !== id)
      );

      if (deleted && !deleted.isRead) {
        setUnreadCount((current) => Math.max(0, current - 1));
      }

      setSuccess("Notification deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setActionId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <RefreshCw className="h-5 w-5 animate-spin" />
          Loading notifications...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-sm text-gray-500">
            Workspace / Notifications
          </p>

          <h1 className="text-2xl font-bold text-gray-900">
            Notifications
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Stay updated with your inventory and business activities.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void fetchNotifications(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => void markAllAsRead()}
            disabled={unreadCount === 0 || actionId !== null}
            className="inline-flex items-center gap-2 rounded-lg bg-[#741F35] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5e192b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Notifications</p>
            <Bell className="h-5 w-5 text-[#741F35]" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {notifications.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Unread</p>
            <BellRing className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {unreadCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Read</p>
            <CheckCheck className="h-5 w-5 text-green-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {notifications.length - unreadCount}
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notifications..."
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "UNREAD", "READ"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                filter === item
                  ? "bg-[#741F35] text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {item === "ALL"
                ? "All"
                : item === "UNREAD"
                  ? "Unread"
                  : "Read"}
            </button>
          ))}
        </div>
      </div>

      {/* Notification List */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">
            Notification Activity
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {filteredNotifications.length} notifications displayed
          </p>
        </div>

        {filteredNotifications.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
              <Bell className="h-7 w-7 text-gray-400" />
            </div>

            <h3 className="mt-4 font-semibold text-gray-900">
              No notifications found
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Your notifications will appear here when there are updates.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredNotifications.map((notification) => {
              const Icon = getNotificationIcon(notification.type);

              return (
                <div
                  key={notification.id}
                  className={`flex flex-col gap-4 p-5 transition hover:bg-gray-50 sm:flex-row sm:items-start ${
                    !notification.isRead ? "bg-[#741F35]/[0.025]" : ""
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getNotificationStyle(notification.type)}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-gray-900">
                        {notification.title}
                      </h3>

                      {!notification.isRead && (
                        <span className="rounded-full bg-[#741F35]/10 px-2 py-0.5 text-xs font-semibold text-[#741F35]">
                          New
                        </span>
                      )}

                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                        {notification.type}
                      </span>
                    </div>

                    <p className="mt-1 text-sm leading-6 text-gray-600">
                      {notification.message}
                    </p>

                    <p className="mt-2 text-xs text-gray-400">
                      {formatDate(notification.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!notification.isRead && (
                      <button
                        type="button"
                        title="Mark as read"
                        aria-label="Mark notification as read"
                        disabled={actionId !== null}
                        onClick={() => void markAsRead(notification.id)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-green-200 hover:bg-green-50 hover:text-green-700 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      title="Delete notification"
                      aria-label="Delete notification"
                      disabled={actionId !== null}
                      onClick={() => void deleteNotification(notification.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}