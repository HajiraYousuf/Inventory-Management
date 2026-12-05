
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  Loader2,
  ShoppingCart,
  CreditCard,
  Package,
  User,
  AlertTriangle,
  Info,
  CheckCircle2,
  XCircle,
  Inbox,
  Clock,
} from "lucide-react";

type NotificationType =
  | "ORDER"
  | "PURCHASE"
  | "PAYMENT"
  | "PRODUCT"
  | "ACCOUNT"
  | "SUCCESS"
  | "WARNING"
  | "ERROR"
  | "INFO"
  | string;

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  link?: string;
};

type FilterType = "ALL" | "UNREAD" | "READ";

function getNotificationIcon(type: string) {
  const normalized = type.toUpperCase();

  if (normalized.includes("ORDER") || normalized.includes("PURCHASE")) {
    return ShoppingCart;
  }

  if (normalized.includes("PAYMENT")) {
    return CreditCard;
  }

  if (normalized.includes("PRODUCT") || normalized.includes("STOCK")) {
    return Package;
  }

  if (normalized.includes("ACCOUNT") || normalized.includes("PROFILE")) {
    return User;
  }

  if (normalized.includes("SUCCESS")) {
    return CheckCircle2;
  }

  if (normalized.includes("WARNING")) {
    return AlertTriangle;
  }

  if (normalized.includes("ERROR")) {
    return XCircle;
  }

  return Info;
}

function getNotificationColor(type: string) {
  const normalized = type.toUpperCase();

  if (normalized.includes("PAYMENT") || normalized.includes("SUCCESS")) {
    return "bg-green-50 text-green-700";
  }

  if (normalized.includes("ORDER") || normalized.includes("PURCHASE")) {
    return "bg-blue-50 text-blue-700";
  }

  if (normalized.includes("WARNING")) {
    return "bg-amber-50 text-amber-700";
  }

  if (normalized.includes("ERROR")) {
    return "bg-red-50 text-red-700";
  }

  if (normalized.includes("PRODUCT") || normalized.includes("STOCK")) {
    return "bg-purple-50 text-purple-700";
  }

  return "bg-gray-100 text-gray-600";
}

function formatDate(dateValue: string) {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getRelativeTime(dateValue: string) {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const difference = Date.now() - date.getTime();
  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} days ago`;

  return formatDate(dateValue);
}

function normalizeNotification(item: unknown): NotificationItem | null {
  if (typeof item !== "object" || item === null) {
    return null;
  }

  const record = item as Record<string, unknown>;

  const id =
    typeof record.id === "string"
      ? record.id
      : typeof record._id === "string"
        ? record._id
        : typeof record._id === "object" &&
            record._id !== null &&
            "$oid" in record._id &&
            typeof record._id.$oid === "string"
          ? record._id.$oid
          : "";

  if (!id) return null;

  const isRead =
    typeof record.isRead === "boolean"
      ? record.isRead
      : typeof record.read === "boolean"
        ? record.read
        : false;

  return {
    id,
    title: typeof record.title === "string" ? record.title : "Notification",
    message:
      typeof record.message === "string"
        ? record.message
        : typeof record.body === "string"
          ? record.body
          : "",
    type: typeof record.type === "string" ? record.type : "INFO",
    isRead,
    createdAt:
      typeof record.createdAt === "string" ||
      typeof record.createdAt === "number"
        ? String(record.createdAt)
        : "",
    link:
      typeof record.link === "string"
        ? record.link
        : typeof record.actionUrl === "string"
          ? record.actionUrl
          : undefined,
  };
}

async function readError(response: Response) {
  const data: unknown = await response.json().catch(() => null);

  if (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string"
  ) {
    return data.message;
  }

  return "Something went wrong. Please try again.";
}

export default function SupplierNotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchNotifications = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      setError("");

      const response = await fetch("/api/notifications", {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const data: unknown = await response.json();

      const rawNotifications = Array.isArray(data)
        ? data
        : typeof data === "object" &&
            data !== null &&
            "notifications" in data &&
            Array.isArray(data.notifications)
          ? data.notifications
          : [];

      const normalized = rawNotifications
        .map(normalizeNotification)
        .filter(
          (item): item is NotificationItem => item !== null
        );

      setNotifications(normalized);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load notifications."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );

  const readCount = notifications.length - unreadCount;

  const filteredNotifications = useMemo(() => {
    if (filter === "UNREAD") {
      return notifications.filter((item) => !item.isRead);
    }

    if (filter === "READ") {
      return notifications.filter((item) => item.isRead);
    }

    return notifications;
  }, [notifications, filter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setSuccess("");
    await fetchNotifications(false);
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      setActiveId(id);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/notifications/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, isRead: true } : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update notification."
      );
    } finally {
      setActiveId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      setMarkingAll(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );

      setSuccess("All notifications have been marked as read.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    try {
      setActiveId(id);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/notifications/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      setNotifications((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccess("Notification deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete notification."
      );
    } finally {
      setActiveId(null);
    }
  };

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!item.isRead) {
      await handleMarkAsRead(item.id);
    }

    if (item.link && item.link.startsWith("/")) {
      window.location.assign(item.link);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-gray-500">
            Stay updated
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#101D35] sm:text-3xl">
            Notifications
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            View updates about your purchases, payments, and supplier account.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={markingAll || unreadCount === 0 || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#101D35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1c3155] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {markingAll ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CheckCheck size={16} />
            )}
            Mark all as read
          </button>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} />
          <p>{success}</p>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                All Notifications
              </p>
              <h2 className="mt-2 text-3xl font-bold text-[#101D35]">
                {notifications.length}
              </h2>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <Bell size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Unread
              </p>
              <h2 className="mt-2 text-3xl font-bold text-amber-600">
                {unreadCount}
              </h2>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
              <BellRing size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Read
              </p>
              <h2 className="mt-2 text-3xl font-bold text-green-600">
                {readCount}
              </h2>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-green-700">
              <CheckCheck size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Notification List */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Recent Notifications
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your latest account updates and messages.
            </p>
          </div>

          <div className="flex rounded-xl bg-gray-100 p-1">
            {(
              [
                { value: "ALL", label: "All" },
                { value: "UNREAD", label: "Unread" },
                { value: "READ", label: "Read" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  filter === tab.value
                    ? "bg-white text-[#101D35] shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {tab.label}
                {tab.value === "UNREAD" && unreadCount > 0 && (
                  <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-700">
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#101D35]" />
            <p className="text-sm text-gray-500">
              Loading notifications...
            </p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
            <div className="rounded-2xl bg-gray-100 p-5 text-gray-400">
              <Inbox size={36} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-gray-800">
              {filter === "UNREAD"
                ? "You're all caught up!"
                : filter === "READ"
                  ? "No read notifications"
                  : "No notifications yet"}
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
              {filter === "UNREAD"
                ? "You don't have any unread notifications."
                : filter === "READ"
                  ? "Notifications you have read will appear here."
                  : "When the Admin sends you updates about purchases or payments, they will appear here."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredNotifications.map((item) => {
              const Icon = getNotificationIcon(item.type);
              const iconColor = getNotificationColor(item.type);
              const isBusy = activeId === item.id;

              return (
                <div
                  key={item.id}
                  className={`group flex gap-3 p-4 transition hover:bg-gray-50 sm:gap-4 sm:px-6 ${
                    !item.isRead ? "bg-blue-50/30" : "bg-white"
                  }`}
                >
                  <div
                    className={`mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconColor}`}
                  >
                    <Icon size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm ${
                          item.isRead
                            ? "font-semibold text-gray-700"
                            : "font-bold text-[#101D35]"
                        }`}
                      >
                        {item.title}
                      </h3>

                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-blue-600" />
                      )}

                      <span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                        {item.type}
                      </span>
                    </div>

                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
                      {item.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                        <Clock size={13} />
                        {getRelativeTime(item.createdAt)}
                      </span>

                      <span className="text-xs text-gray-400">
                        {formatDate(item.createdAt)}
                      </span>

                      {item.link && item.link.startsWith("/") && (
                        <button
                          type="button"
                          onClick={() => void handleOpenNotification(item)}
                          className="text-xs font-semibold text-blue-700 hover:underline"
                        >
                          View details
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-start gap-1">
                    {!item.isRead && (
                      <button
                        type="button"
                        title="Mark as read"
                        onClick={() => void handleMarkAsRead(item.id)}
                        disabled={isBusy}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-green-50 hover:text-green-700 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <Check size={17} />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      title="Delete notification"
                      onClick={() => void handleDelete(item.id)}
                      disabled={isBusy}
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && notifications.length > 0 && (
          <div className="border-t border-gray-100 bg-gray-50/70 px-5 py-3 text-center">
            <p className="text-xs text-gray-500">
              Showing {filteredNotifications.length} of {notifications.length} notifications
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
