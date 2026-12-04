
"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import DashboardStats from "@/components/admin/DashboardStats";
import {
  ArrowRight,
  PackageCheck,
  Clock,
  ShieldCheck,
  RefreshCw,
  ShoppingCart,
} from "lucide-react";

interface Sale {
  _id?: string;
  id?: string;
  saleNo?: string;
  clientName?: string;
  itemCount?: number;
  items?: unknown[];
  totalAmount?: number;
  status?: string;
  saleDate?: string;
}

interface Purchase {
  status?: string;
}

interface DashboardData {
  sales: Sale[];
  pendingPurchases: number;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatStatus(status?: string): string {
  if (!status) return "Unknown";

  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getStatusStyle(status?: string): string {
  switch (status?.toUpperCase()) {
    case "COMPLETED":
      return "bg-emerald-50 text-emerald-700";

    case "PENDING":
      return "bg-amber-50 text-amber-700";

    case "PROCESSING":
      return "bg-blue-50 text-blue-700";

    case "CANCELLED":
      return "bg-red-50 text-red-700";

    default:
      return "bg-slate-100 text-slate-700";
  }
}

export default function AdminDashboardPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [pendingPurchases, setPendingPurchases] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [salesResponse, purchasesResponse] = await Promise.all([
        fetch("/api/sales", { cache: "no-store" }),
        fetch("/api/purchases", { cache: "no-store" }),
      ]);

      if (!salesResponse.ok) {
        throw new Error("Failed to load sales data");
      }

      if (!purchasesResponse.ok) {
        throw new Error("Failed to load purchases data");
      }

      const salesData: { sales?: Sale[] } =
        await salesResponse.json();

      const purchasesData: { purchases?: Purchase[] } =
        await purchasesResponse.json();

      const salesList = Array.isArray(salesData.sales)
        ? salesData.sales
        : [];

      const purchasesList = Array.isArray(purchasesData.purchases)
        ? purchasesData.purchases
        : [];

      setSales(salesList);

      setPendingPurchases(
        purchasesList.filter(
          (purchase) =>
            purchase.status?.toUpperCase() === "PENDING"
        ).length
      );
    } catch (err: unknown) {
      console.error("DASHBOARD ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard data"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  const recentSales = sales.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#741F35]">
            Overview
          </span>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor your inventory, sales, purchases and business activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchDashboardData()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          <Link
            href="/admin/purchases"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Record Purchase
          </Link>

          <Link
            href="/admin/sales"
            className="rounded-xl bg-[#741F35] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#5D182B]"
          >
            New Sale
          </Link>
        </div>
      </div>

      {/* Dashboard Statistics */}
      <DashboardStats />

      {/* Error Message */}
      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={() => void fetchDashboardData()}
            className="text-sm font-semibold text-red-700 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Main Dashboard Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* Recent Sales */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recent Sales Orders
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Latest transactions from your sales records
              </p>
            </div>

            <Link
              href="/admin/sales"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#741F35] hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4">Order ID</th>
                  <th className="pb-3 pr-4">Client</th>
                  <th className="pb-3 pr-4">Items</th>
                  <th className="pb-3 pr-4">Total</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center">
                      <RefreshCw className="mx-auto h-5 w-5 animate-spin text-[#741F35]" />
                      <p className="mt-2 text-sm text-slate-500">
                        Loading sales...
                      </p>
                    </td>
                  </tr>
                ) : recentSales.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center">
                      <ShoppingCart className="mx-auto h-8 w-8 text-slate-300" />
                      <p className="mt-2 font-medium text-slate-700">
                        No sales yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Your recent sales will appear here.
                      </p>
                    </td>
                  </tr>
                ) : (
                  recentSales.map((sale, index) => (
                    <tr
                      key={sale.id || sale._id || `sale-${index}`}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="py-4 pr-4 font-semibold text-[#741F35]">
                        {sale.saleNo || "N/A"}
                      </td>

                      <td className="py-4 pr-4 font-medium text-slate-800">
                        {sale.clientName || "Walk-in customer"}
                      </td>

                      <td className="py-4 pr-4 text-slate-600">
                        {sale.itemCount ?? sale.items?.length ?? 0}
                      </td>

                      <td className="py-4 pr-4 font-semibold text-slate-900">
                        {formatCurrency(Number(sale.totalAmount ?? 0))}
                      </td>

                      <td className="py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(sale.status)}`}
                        >
                          {formatStatus(sale.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && sales.length > 5 && (
            <div className="mt-4 border-t border-slate-100 pt-4 text-center">
              <Link
                href="/admin/sales"
                className="text-sm font-semibold text-[#741F35] hover:underline"
              >
                View all {sales.length} sales
              </Link>
            </div>
          )}
        </div>

        {/* Warehouse Health */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-bold text-slate-900">
            Warehouse Health
          </h2>

          <div className="space-y-3">

            {/* Stock Sync */}
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5">
              <PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#741F35]" />

              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Stock Management
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Product quantities are updated through purchases and sales.
                </p>
              </div>
            </div>

            {/* Pending Purchases */}
            <Link
              href="/admin/purchases"
              className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 transition hover:bg-slate-100"
            >
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  Pending Purchases
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {loading
                    ? "Loading pending purchases..."
                    : `${pendingPurchases} purchase${pendingPurchases === 1 ? "" : "s"} waiting for review.`}
                </p>
              </div>

              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
            </Link>

            {/* Security */}
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />

              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Role Access Protected
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Admin pages are protected by role-based authorization.
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
