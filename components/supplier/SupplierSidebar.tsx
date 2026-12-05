
"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  CreditCard,
  Bell,
  UserRound,
  LogOut,
  Boxes,
  ChevronRight,
} from "lucide-react";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", href: "/supplier/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "My Products", href: "/supplier/products", icon: Package },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { label: "Supply Orders", href: "/supplier/orders", icon: ClipboardList },
      { label: "Payments", href: "/supplier/payments", icon: CreditCard },
      { label: "Notifications", href: "/supplier/notifications", icon: Bell },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { label: "My Profile", href: "/supplier/profile", icon: UserRound },
    ],
  },
];

export function SupplierSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
    }
  }

  return (
    <aside className="flex h-full w-64 flex-col border-r border-slate-700 bg-[#101D35] text-white">

      {/* BRAND */}
      <div className="border-b border-white/10 px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500 text-white shadow-lg shadow-blue-500/20">
            <Boxes size={23} strokeWidth={2.2} />
          </div>

          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              INVENTORY PRO
            </h1>
            <p className="text-xs font-medium text-slate-400">
              Supplier Portal
            </p>
          </div>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
        {navigation.map((group) => (
          <div key={group.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.16em] text-slate-500">
              {group.title}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-blue-500/15 text-blue-400 shadow-sm"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        size={19}
                        strokeWidth={isActive ? 2.4 : 1.9}
                        className={
                          isActive
                            ? "text-blue-400"
                            : "text-slate-400 group-hover:text-white"
                        }
                      />
                      {item.label}
                    </span>

                    {isActive && (
                      <ChevronRight size={16} className="text-blue-400" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* LOGOUT */}
      <div className="border-t border-white/10 p-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400"
        >
          <LogOut size={19} />
          Sign Out
        </button>

        <p className="mt-3 text-center text-[10px] text-slate-500">
          Inventory Pro © 2026
        </p>
      </div>
    </aside>
  );
}
