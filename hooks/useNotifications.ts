"use client";

import { useState, useEffect, useCallback, useMemo } from "react";

export interface NotificationItem {
  id: string;
  title: string;
  message?: string;
  read: boolean;
  createdAt?: string;
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    const res = await fetch("/api/notifications", { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Failed to load notifications");
    }
    const data = await res.json();
    return Array.isArray(data) ? data : data.notifications ?? [];
  }, []);

  useEffect(() => {
    let active = true;

    loadNotifications()
      .then((items) => {
        if (!active) return;
        setNotifications(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Error loading notifications"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadNotifications]);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await loadNotifications();
      setNotifications(items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error loading notifications"
      );
    } finally {
      setLoading(false);
    }
  }, [loadNotifications]);

  const markAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    try {
      await fetch(`/api/notifications`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, read: true }),
      });
    } catch {
      // Keep optimistic state
    }
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    refetch,
  };
}