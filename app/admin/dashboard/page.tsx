import React from "react";
import Link from "next/link";
import DashboardStats from "@/components/admin/DashboardStats";
import { ArrowRight, PackageCheck, Clock, ShieldCheck } from "lucide-react";

const recentOrders = [
  {
    id: "ORD-1042",
    client: "Hargeisa General Store",
    items: 18,
    total: "$1,420.00",
    status: "Completed",
  },
  {
    id: "ORD-1041",
    client: "Somaliland Medical Supply",
    items: 9,
    total: "$890.00",
    status: "Pending",
  },
  {
    id: "ORD-1040",
    client: "Beder Wholesale",
    items: 32,
    total: "$3,150.00",
    status: "Completed",
  },
  {
    id: "ORD-1039",
    client: "Berbera Mart",
    items: 6,
    total: "$410.00",
    status: "Processing",
  },
];

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      {/* Page Title & Breadcrumb */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold tracking-wider text-[#2563EB] uppercase">
            Overview
          </span>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track stock levels, recent orders, suppliers, and daily revenue.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/purchases"
            className="rounded-xl border border-slate-200 bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#0F172A] shadow-2xs transition hover:bg-slate-50"
          >
            Record Purchase
          </Link>
          <Link
            href="/admin/sales"
            className="rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#172554]"
          >
            New Sale
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <DashboardStats />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Sales Table (2 cols) */}
        <div className="rounded-2xl border border-slate-200/80 bg-[#FFFFFF] p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Recent Sales Orders
              </h2>
              <p className="text-xs text-slate-500">
                Latest client transactions across your inventory
              </p>
            </div>
            <Link
              href="/admin/sales"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="pb-3">Order ID</th>
                  <th className="pb-3">Client</th>
                  <th className="pb-3">Items</th>
                  <th className="pb-3">Total</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="transition hover:bg-[#F8FAFC]">
                    <td className="py-3.5 font-semibold text-[#172554]">
                      {order.id}
                    </td>
                    <td className="py-3.5 font-medium text-[#0F172A]">
                      {order.client}
                    </td>
                    <td className="py-3.5 text-slate-600">{order.items}</td>
                    <td className="py-3.5 font-semibold text-[#0F172A]">
                      {order.total}
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          order.status === "Completed"
                            ? "bg-blue-50 text-[#2563EB]"
                            : order.status === "Pending"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Status / Shortcuts (1 col) */}
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-[#FFFFFF] p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#0F172A]">
            Warehouse Health
          </h2>

          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl bg-[#F8FAFC] p-3.5">
              <PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Stock Sync Active
                </p>
                <p className="text-xs text-slate-500">
                  Purchases and sales update product quantities automatically.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-[#F8FAFC] p-3.5">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#172554]" />
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Pending Approvals
                </p>
                <p className="text-xs text-slate-500">
                  2 supplier deliveries waiting for stock verification.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-[#F8FAFC] p-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Role Access Protected
                </p>
                <p className="text-xs text-slate-500">
                  Admin routes restricted to authorized management accounts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}