
"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Clock,
  CreditCard,
  RefreshCw,
  ArrowRight,
  TrendingUp,
  Loader2,
  ClipboardList,
} from "lucide-react";

interface SupplierOrder {
  _id?: string;
  id?: string;
  purchaseNo?: string;
  totalAmount: number;
  status: string;
  paymentStatus?: string;
  purchaseDate?: string;
  createdAt?: string;
  items?: Array<{
    productName?: string;
    name?: string;
    quantity?: number;
  }>;
  supplier?: {
    companyName?: string;
    user?: {
      fullName?: string;
    };
  };
}

interface SupplierPayment {
  _id?: string;
  id?: string;
  paymentNo?: string;
  amount: number;
  status: string;
  paymentDate?: string;
  createdAt?: string;
}

interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalPayments: number;
}

const initialStats: DashboardStats = {
  totalOrders: 0,
  pendingOrders: 0,
  completedOrders: 0,
  totalPayments: 0,
};

function extractArray<T>(data: unknown, key: string): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (
    typeof data === "object" &&
    data !== null &&
    key in data &&
    Array.isArray(data[key as keyof typeof data])
  ) {
    return data[key as keyof typeof data] as T[];
  }

  return [];
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(value);
}

function formatDate(value?: string): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStatusClass(status: string): string {
  switch (status.toUpperCase()) {
    case "COMPLETED":
    case "APPROVED":
    case "RECEIVED":
    case "PAID":
      return "bg-green-100 text-green-700";

    case "PENDING":
      return "bg-amber-100 text-amber-700";

    case "CANCELLED":
    case "REJECTED":
    case "FAILED":
      return "bg-red-100 text-red-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
}

export default function SupplierDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>(initialStats);
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [ordersRes, paymentsRes] = await Promise.all([
        fetch("/api/purchases", {
          cache: "no-store",
          credentials: "include",
        }),
        fetch("/api/payments", {
          cache: "no-store",
          credentials: "include",
        }),
      ]);

      if (!ordersRes.ok) {
        throw new Error("Unable to load supplier orders.");
      }

      if (!paymentsRes.ok) {
        throw new Error("Unable to load supplier payments.");
      }

      const [ordersData, paymentsData]: [unknown, unknown] =
        await Promise.all([
          ordersRes.json(),
          paymentsRes.json(),
        ]);

      const orderList = extractArray<SupplierOrder>(
        ordersData,
        "purchases"
      );

      const paymentList = extractArray<SupplierPayment>(
        paymentsData,
        "payments"
      );

      const pending = orderList.filter(
        (order) => order.status?.toUpperCase() === "PENDING"
      );

      const completed = orderList.filter(
        (order) => order.status?.toUpperCase() === "RECEIVED"
      );

      const completedPayments = paymentList.filter(
        (payment) => payment.status?.toUpperCase() === "COMPLETED"
      );

      const totalPayments = completedPayments.reduce(
        (sum, payment) => sum + (Number(payment.amount) || 0),
        0
      );

      setOrders(orderList);

      setStats({
        totalOrders: orderList.length,
        pendingOrders: pending.length,
        completedOrders: completed.length,
        totalPayments,
      });
    } catch (err) {
      console.error("SUPPLIER DASHBOARD ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const recentOrders = [...orders]
    .sort((a, b) => {
      const dateA = new Date(
        a.purchaseDate || a.createdAt || 0
      ).getTime();

      const dateB = new Date(
        b.purchaseDate || b.createdAt || 0
      ).getTime();

      return dateB - dateA;
    })
    .slice(0, 5);

  const cards = [
    {
      title: "Total Orders",
      value: stats.totalOrders,
      description: "Your supply orders",
      icon: ShoppingBag,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Pending Orders",
      value: stats.pendingOrders,
      description: "Orders awaiting review",
      icon: Clock,
      color: "bg-amber-100 text-amber-700",
    },
    {
      title: "Completed Orders",
      value: stats.completedOrders,
      description: "Successfully received orders",
      icon: ClipboardList,
      color: "bg-purple-100 text-purple-700",
    },
    {
      title: "Total Payments",
      value: formatCurrency(stats.totalPayments),
      description: "Completed payments",
      icon: CreditCard,
      color: "bg-green-100 text-green-700",
    },
  ];

  return (
    <div className="space-y-7">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#741F35]">
            Supplier Workspace
          </p>

          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Dashboard Overview
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Monitor your orders and payments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchDashboard()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#741F35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5D192B] disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={() => void fetchDashboard()}
            className="text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-gray-900">
            Business Overview
          </h2>

          <p className="text-sm text-gray-500">
            Your supplier account statistics
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    {card.title}
                  </p>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}
                  >
                    <Icon size={21} />
                  </div>
                </div>

                <h3 className="mt-4 text-2xl font-bold text-gray-900">
                  {loading ? (
                    <span className="text-gray-300">...</span>
                  ) : (
                    card.value
                  )}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Orders */}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 p-5">
          <div>
            <h2 className="font-bold text-gray-900">
              Recent Supply Orders
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Your latest purchase records
            </p>
          </div>

          <Link
            href="/supplier/orders"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#741F35] hover:underline"
          >
            View all
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-gray-400"
                  >
                    <Loader2 className="mx-auto mb-2 animate-spin" />
                    Loading orders...
                  </td>
                </tr>
              ) : recentOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-10 text-center text-gray-500"
                  >
                    <ClipboardList
                      className="mx-auto mb-2 text-gray-300"
                      size={28}
                    />
                    No orders found.
                  </td>
                </tr>
              ) : (
                recentOrders.map((order, index) => (
                  <tr
                    key={order.id || order._id || `order-${index}`}
                    className="hover:bg-gray-50"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                      {order.purchaseNo || "Purchase Order"}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-500">
                      {formatDate(
                        order.purchaseDate || order.createdAt
                      )}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                      {formatCurrency(Number(order.totalAmount) || 0)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(order.status || "")}`}
                      >
                        {order.status || "Unknown"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Links */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/supplier/orders"
          className="group flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-[#741F35]/40"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-[#741F35]/10 p-3 text-[#741F35]">
              <ShoppingBag size={21} />
            </div>

            <div>
              <h3 className="font-bold text-gray-900">
                Manage Orders
              </h3>

              <p className="text-sm text-gray-500">
                View your supply orders
              </p>
            </div>
          </div>

          <ArrowRight
            size={18}
            className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#741F35]"
          />
        </Link>

        <Link
          href="/supplier/payments"
          className="group flex items-center justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-[#741F35]/40"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-3 text-green-700">
              <TrendingUp size={21} />
            </div>

            <div>
              <h3 className="font-bold text-gray-900">
                Payment History
              </h3>

              <p className="text-sm text-gray-500">
                Track your payments
              </p>
            </div>
          </div>

          <ArrowRight
            size={18}
            className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-[#741F35]"
          />
        </Link>
      </section>
    </div>
  );
}
