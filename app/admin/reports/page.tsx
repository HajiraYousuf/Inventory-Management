"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  Users,
  Truck,
  ShoppingCart,
  PackageCheck,
  CreditCard,
  RefreshCw,
  TrendingUp,
  CalendarDays,
  FileBarChart,
} from "lucide-react";

interface ReportSummary {
  totalProducts: number;
  totalClients: number;
  totalSuppliers: number;
  totalSales: number;
  salesCount: number;
  totalPurchases: number;
  purchasesCount: number;
  totalPayments: number;
  paymentsCount: number;
  lowStockCount: number;
}

interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  minStock: number;
  unit: string;
}

interface RecentTransaction {
  id: string;
  saleNo?: string;
  purchaseNo?: string;
  totalAmount: number;
  status: string;
  paymentStatus?: string;
  saleDate?: string;
  purchaseDate?: string;
  createdAt?: string;
}

interface ReportsData {
  summary: ReportSummary;
  lowStockProducts: LowStockProduct[];
  recentSales: RecentTransaction[];
  recentPurchases: RecentTransaction[];
}

const emptySummary: ReportSummary = {
  totalProducts: 0,
  totalClients: 0,
  totalSuppliers: 0,
  totalSales: 0,
  salesCount: 0,
  totalPurchases: 0,
  purchasesCount: 0,
  totalPayments: 0,
  paymentsCount: 0,
  lowStockCount: 0,
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value?: string): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusClass(status: string): string {
  switch (status.toUpperCase()) {
    case "COMPLETED":
    case "RECEIVED":
    case "PAID":
      return "bg-green-50 text-green-700";

    case "PENDING":
    case "PROCESSING":
      return "bg-amber-50 text-amber-700";

    case "CANCELLED":
    case "FAILED":
      return "bg-red-50 text-red-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchReports = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch("/api/reports", {
        method: "GET",
        cache: "no-store",
      });

      const result: ReportsData | { message?: string } =
        await response.json();

      if (!response.ok) {
        throw new Error(
          "message" in result
            ? result.message || "Failed to load reports"
            : "Failed to load reports"
        );
      }

      setData(result as ReportsData);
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
    void fetchReports();
  }, [fetchReports]);

  const summary = data?.summary ?? emptySummary;

  const statCards = [
    {
      title: "Active Products",
      value: formatNumber(summary.totalProducts),
      description: "Currently active products",
      icon: Boxes,
      iconStyle: "bg-blue-50 text-blue-700",
    },
    {
      title: "Total Clients",
      value: formatNumber(summary.totalClients),
      description: "Registered clients",
      icon: Users,
      iconStyle: "bg-purple-50 text-purple-700",
    },
    {
      title: "Total Suppliers",
      value: formatNumber(summary.totalSuppliers),
      description: "Registered suppliers",
      icon: Truck,
      iconStyle: "bg-orange-50 text-orange-700",
    },
    {
      title: "Sales",
      value: formatNumber(summary.totalSales),
      description: `${summary.salesCount} sales recorded`,
      icon: ShoppingCart,
      iconStyle: "bg-green-50 text-green-700",
    },
    {
      title: "Purchases",
      value: formatNumber(summary.totalPurchases),
      description: `${summary.purchasesCount} purchases recorded`,
      icon: PackageCheck,
      iconStyle: "bg-indigo-50 text-indigo-700",
    },
    {
      title: "Completed Payments",
      value: formatNumber(summary.totalPayments),
      description: `${summary.paymentsCount} completed payments`,
      icon: CreditCard,
      iconStyle: "bg-emerald-50 text-emerald-700",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <RefreshCw className="h-5 w-5 animate-spin" />
          Loading reports...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
            <FileBarChart className="h-4 w-4" />
            Workspace / Reports
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            Reports & Analytics
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Monitor your business performance and inventory overview.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchReports(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load reports</p>
            <p className="mt-1">{error}</p>
            <button
              type="button"
              onClick={() => void fetchReports(true)}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    {stat.title}
                  </p>

                  <h2 className="mt-3 text-2xl font-bold text-gray-900">
                    {stat.value}
                  </h2>
                </div>

                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconStyle}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                {stat.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Inventory Alert */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-semibold text-gray-900">
                Low Stock Products
              </h2>
              <p className="text-sm text-gray-500">
                Products that need restocking
              </p>
            </div>
          </div>

          <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-700">
            {summary.lowStockCount} products
          </span>
        </div>

        {!data?.lowStockProducts.length ? (
          <div className="p-8 text-center">
            <PackageCheck className="mx-auto h-8 w-8 text-green-600" />
            <p className="mt-2 font-medium text-gray-800">
              All stock levels look good
            </p>
            <p className="mt-1 text-sm text-gray-500">
              There are no active products below their minimum stock level.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">SKU</th>
                  <th className="px-5 py-3 font-semibold">Current Stock</th>
                  <th className="px-5 py-3 font-semibold">Minimum Stock</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {data.lowStockProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {product.name}
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {product.sku}
                    </td>

                    <td className="px-5 py-4 font-semibold text-red-600">
                      {product.quantity} {product.unit}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {product.minStock} {product.unit}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                        Low Stock
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Recent Sales */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 p-5">
            <div>
              <h2 className="font-semibold text-gray-900">Recent Sales</h2>
              <p className="mt-1 text-sm text-gray-500">
                Latest sales transactions
              </p>
            </div>

            <TrendingUp className="h-5 w-5 text-green-600" />
          </div>

          {!data?.recentSales.length ? (
            <p className="p-8 text-center text-sm text-gray-500">
              No sales records found.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {data.recentSales.map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {sale.saleNo || "Sale"}
                    </p>

                    <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDate(sale.saleDate || sale.createdAt)}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      {formatNumber(Number(sale.totalAmount || 0))}
                    </p>

                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-1 text-xs font-medium ${statusClass(sale.status)}`}
                    >
                      {sale.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Purchases */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 p-5">
            <div>
              <h2 className="font-semibold text-gray-900">
                Recent Purchases
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Latest purchase transactions
              </p>
            </div>

            <PackageCheck className="h-5 w-5 text-indigo-600" />
          </div>

          {!data?.recentPurchases.length ? (
            <p className="p-8 text-center text-sm text-gray-500">
              No purchase records found.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {data.recentPurchases.map((purchase) => (
                <div
                  key={purchase.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {purchase.purchaseNo || "Purchase"}
                    </p>

                    <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDate(
                        purchase.purchaseDate || purchase.createdAt
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      {formatNumber(Number(purchase.totalAmount || 0))}
                    </p>

                    <span
                      className={`mt-1 inline-block rounded-full px-2 py-1 text-xs font-medium ${statusClass(purchase.status)}`}
                    >
                      {purchase.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="flex items-center gap-2 text-xs text-gray-400">
        <CalendarDays className="h-4 w-4" />
        Report data is refreshed from your current database.
      </div>
    </div>
  );
}