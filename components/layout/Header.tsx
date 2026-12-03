"use client";

import React from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { Dropdown } from "@/components/ui/Dropdown";
import { Badge } from "@/components/ui/Badge";

interface HeaderProps {
  title?: string;
  onMenuClick?: () => void;
}

export function Header({ title = "Dashboard", onMenuClick }: HeaderProps) {
  const { user, logout } = useAuth();
  const { unreadCount, notifications, markAsRead } = useNotifications();

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF] border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-[#0F172A] hover:bg-[#F8FAFC]"
            aria-label="Toggle navigation"
          >
            ☰
          </button>
        )}
        <h1 className="text-base sm:text-lg font-semibold text-[#172554]">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <Dropdown
          trigger={
            <button
              type="button"
              className="relative p-2 rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100 text-sm"
            >
              🔔
              {unreadCount > 0 && (
                <span className=" -top-1 -right-1 absolute h-5 min-w-5 px-1 rounded-full bg-[#2563EB] text-white text-[11px] font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          }
          items={
            notifications.length > 0
              ? notifications.slice(0, 5).map((n) => ({
                  label: `${n.read ? "✓" : "•"} ${n.title}`,
                  onClick: () => markAsRead(n.id),
                }))
              : [{ label: "No new notifications", onClick: () => {} }]
          }
        />

        <Dropdown
          trigger={
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-[#0F172A]">
                  {user?.name || "Account"}
                </p>
                <p className="text-[11px] text-slate-500">
                  {user?.email || "Signed in"}
                </p>
              </div>
              {user?.role && <Badge label={user.role} tone="blue" />}
            </div>
          }
          items={[
            { label: "Sign out", onClick: logout, danger: true },
          ]}
        />
      </div>
    </header>
  );
}