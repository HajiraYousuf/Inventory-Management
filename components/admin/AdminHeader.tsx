
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  Bell,
  Search,
  Plus,
  ChevronRight,
} from "lucide-react";

interface AdminHeaderProps {
  onMenuClick: () => void;
  adminName?: string;
  adminEmail?: string;
}

const pageTitles: Record<string, string> = {
  dashboard: "Dashboard",
  products: "Products",
  categories: "Categories",
  suppliers: "Suppliers",
  clients: "Clients",
  purchases: "Purchases",
  sales: "Sales",
  inventory: "Inventory",
  payments: "Payments",
  reports: "Reports",
  users: "Users",
  settings: "Settings",
  notifications: "Notifications",
};

export default function AdminHeader({
  onMenuClick,
  adminName = "System Admin",
  adminEmail = "admin@inventory.local",
}: AdminHeaderProps) {
  const pathname = usePathname();

  const currentPage =
    pageTitles[pathname.split("/").filter(Boolean).pop() || "dashboard"] ||
    "Dashboard";

  const initials = adminName
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      {/* Left */}
      <div className="flex min-w-0 items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
            <span>Workspace</span>
            <ChevronRight className="h-3 w-3" />
            <span className="font-medium text-blue-600">{currentPage}</span>
          </div>

          <h2 className="truncate text-lg font-bold tracking-tight text-[#101D3A] sm:mt-1 sm:text-xl">
            {currentPage}
          </h2>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Search */}
        <div className="relative hidden w-52 lg:block xl:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="text"
            placeholder="Search anything..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
          />
        </div>

        {/* Quick action */}
        <Link
          href="/admin/products"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 sm:px-4 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Products</span>
          <span className="sm:hidden">Add</span>
        </Link>

        {/* Notifications */}
        <Link
          href="/admin/notifications"
          aria-label="Notifications"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
        >
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-[9px] top-[8px] h-2 w-2 rounded-full border-2 border-white bg-blue-600" />
        </Link>

        {/* Profile */}
        <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3 sm:pl-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-blue-100 bg-[#101D3A] text-xs font-bold text-white shadow-sm">
            {initials}
          </div>

          <div className="hidden min-w-0 md:block">
            <p className="max-w-[130px] truncate text-xs font-bold text-slate-800">
              {adminName}
            </p>
            <p className="max-w-[150px] truncate text-[11px] text-slate-400">
              {adminEmail}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
