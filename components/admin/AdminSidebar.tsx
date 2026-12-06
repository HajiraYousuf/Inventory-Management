
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Truck,
  Users,
  ShoppingBag,
  Receipt,
  Boxes,
  CreditCard,
  BarChart3,
  Settings,
  X,
  LogOut,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";

interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
  onLogout?: () => void;
}

const navGroups = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "Products", href: "/admin/products", icon: Package },
      { label: "Categories", href: "/admin/categories", icon: FolderTree },
      { label: "Suppliers", href: "/admin/suppliers", icon: Truck },
      { label: "Clients", href: "/admin/clients", icon: Users },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { label: "Purchases", href: "/admin/purchases", icon: ShoppingBag },
      { label: "Sales", href: "/admin/sales", icon: Receipt },
      { label: "Inventory", href: "/admin/inventory", icon: Boxes },
      { label: "Payments", href: "/admin/payments", icon: CreditCard },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { label: "Reports", href: "/admin/reports", icon: BarChart3 },
      { label: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export default function AdminSidebar({
  open,
  onClose,
  onLogout,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  function handleConfirmLogout() {
    if (!onLogout || loggingOut) return;

    try {
      setLoggingOut(true);
      setLogoutError("");
      onLogout();
    } catch (error) {
      console.error("ADMIN LOGOUT ERROR:", error);
      setLogoutError("Logout failed. Please try again.");
      setLoggingOut(false);
    }
  }

  function handleCloseModal() {
    if (loggingOut) return;

    setShowLogoutModal(false);
    setLogoutError("");
  }

  return (
    <>
      {/* Mobile Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[270px] flex-col border-r border-white/[0.08] bg-[#101D3A] text-white shadow-2xl transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.08] px-5">
          <Link
            href="/admin/dashboard"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/40">
              <Boxes className="h-5 w-5 text-white" />
            </div>

            <div>
              <h1 className="text-[15px] font-extrabold tracking-wide text-white">
                INVENTORY PRO
              </h1>
              <p className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-slate-400">
                MANAGEMENT SYSTEM
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="min-h-0 flex-1 space-y-6 overflow-x-hidden overflow-y-scroll overscroll-contain px-3 py-6 [scrollbar-color:#64748b_#101D3A] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-[#101D3A] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-500 [&::-webkit-scrollbar-thumb:hover]:bg-slate-300">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-3 px-3 text-[10px] font-extrabold tracking-[0.18em] text-slate-400">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={`group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-semibold tracking-[0.01em] transition-all duration-200 ${
                        isActive
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                          : "text-slate-300 hover:bg-white/[0.07] hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-white" />
                      )}

                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition-all duration-200 ${
                          isActive
                            ? "text-white"
                            : "text-slate-400 group-hover:text-blue-300"
                        }`}
                        strokeWidth={2}
                      />

                      <span className="flex-1">{item.label}</span>

                      {isActive && (
                        <ChevronRight className="h-4 w-4 text-blue-100" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Admin Profile & Logout */}
        <div className="shrink-0 border-t border-white/[0.08] bg-[#0D1933] p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.05] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white shadow-md">
              A
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-bold text-white">
                Administrator
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-400">
                System Admin
              </p>
            </div>

            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
          </div>

          <button
            type="button"
            onClick={() => {
              setLogoutError("");
              setShowLogoutModal(true);
            }}
            className="group flex w-full items-center gap-3 rounded-xl bg-red-500/20 px-3.5 py-3 text-[13px] font-semibold text-red-300 transition-all duration-200 hover:bg-red-500/30 hover:text-red-400"
          >
            <LogOut className="h-[18px] w-[18px] text-red-400 transition group-hover:text-red-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !loggingOut
            ) {
              handleCloseModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-logout-title"
            className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertTriangle size={25} />
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                disabled={loggingOut}
                aria-label="Close confirmation"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <h2
              id="admin-logout-title"
              className="mt-5 text-xl font-bold text-[#101D35]"
            >
              Confirm Logout
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to sign out of your administrator
              account? You will need to login again to access the
              dashboard.
            </p>

            {logoutError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
              >
                {logoutError}
              </p>
            )}

            {/* Modal Actions */}
            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleCloseModal}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={loggingOut || !onLogout}
                onClick={handleConfirmLogout}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut size={16} />
                {loggingOut ? "Logging out..." : "Confirm Logout"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
