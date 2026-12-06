
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  ShoppingBag,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  Eye,
  RefreshCw,
  ArrowRight,
  Loader2,
  CalendarDays,
} from "lucide-react";

type OrderItem = {
  productId?: string;
  name?: string;
  productName?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

type Order = {
  id: string;
  _id?: string;
  saleNo?: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  saleDate?: string;
  createdAt?: string;
  notes?: string;
  items?: OrderItem[];
};

function getStatusStyle(status: string) {
  switch (status.toUpperCase()) {
    case "COMPLETED":
    case "DELIVERED":
      return "bg-emerald-50 text-emerald-700";
    case "PENDING":
      return "bg-amber-50 text-amber-700";
    case "PROCESSING":
      return "bg-blue-50 text-blue-700";
    case "CANCELLED":
    case "REJECTED":
      return "bg-red-50 text-red-700";
    case "SHIPPED":
      return "bg-purple-50 text-purple-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function getStatusIcon(status: string) {
  switch (status.toUpperCase()) {
    case "COMPLETED":
    case "DELIVERED":
      return <CheckCircle size={15} />;
    case "CANCELLED":
    case "REJECTED":
      return <XCircle size={15} />;
    case "SHIPPED":
      return <Truck size={15} />;
    default:
      return <Clock size={15} />;
  }
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [filter, setFilter] = useState("ALL");

  async function fetchOrders() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/sales", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        window.location.href =
          "/login?returnUrl=%2Fclient%2Forders";
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          "Unable to load your orders."
        );
      }

      const result = Array.isArray(data)
        ? data
        : data.sales || [];

      setOrders(result);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchOrders();
  }, []);

  const filteredOrders =
    filter === "ALL"
      ? orders
      : orders.filter(
          (order) =>
            order.status?.toUpperCase() === filter
        );

  const totalSpent = orders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  const pendingOrders = orders.filter(
    (order) => order.status?.toUpperCase() === "PENDING"
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#D9A441]">
              Shopping Account
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#101D35]">
              My Orders
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Track and manage all your purchases.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => void fetchOrders()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#101D35] hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              href="/client/products"
              className="inline-flex items-center gap-2 rounded-xl bg-[#101D35] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1c3155]"
            >
              Shop Products
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Total Orders
                </p>
                <h2 className="mt-2 text-3xl font-bold text-[#101D35]">
                  {orders.length}
                </h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <ShoppingBag size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Pending Orders
                </p>
                <h2 className="mt-2 text-3xl font-bold text-[#101D35]">
                  {pendingOrders}
                </h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Clock size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Total Order Value
                </p>
                <h2 className="mt-2 text-3xl font-bold text-[#101D35]">
                  ${totalSpent.toFixed(2)}
                </h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Package size={23} />
              </div>
            </div>
          </div>

        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            Order History
          </h2>

          <div className="flex flex-wrap gap-2">
            {["ALL", "PENDING", "PROCESSING", "COMPLETED", "CANCELLED"].map(
              (status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    filter === status
                      ? "bg-[#101D35] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {status === "ALL" ? "All Orders" : status}
                </button>
              )
            )}
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#101D35]" />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <ShoppingBag size={28} className="text-[#101D35]" />
            </div>

            <h3 className="mt-5 text-xl font-bold text-[#101D35]">
              {orders.length === 0
                ? "No orders yet"
                : "No matching orders"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {orders.length === 0
                ? "You haven't placed any orders yet. Explore our products and make your first purchase."
                : "There are no orders with this status."}
            </p>

            {orders.length === 0 && (
              <Link
                href="/client/products"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#101D35] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1c3155]"
              >
                Browse Products
                <ArrowRight size={17} />
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const orderId = order.id || order._id || "";

              return (
                <div
                  key={orderId}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-bold text-[#101D35]">
                          {order.saleNo || `Order #${orderId.slice(-6)}`}
                        </h3>

                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(order.status || "")}`}
                        >
                          {getStatusIcon(order.status || "")}
                          {order.status || "UNKNOWN"}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={14} />
                          {order.saleDate || order.createdAt
                            ? new Date(
                                order.saleDate || order.createdAt!
                              ).toLocaleDateString()
                            : "Date unavailable"}
                        </span>

                        <span className="flex items-center gap-1.5">
                          <Package size={14} />
                          {order.items?.length || 0} different product(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                      <div>
                        <p className="text-xs text-slate-500">
                          Order Total
                        </p>
                        <p className="mt-1 text-xl font-bold text-[#101D35]">
                          ${Number(order.totalAmount || 0).toFixed(2)}
                        </p>
                      </div>

                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#101D35] hover:bg-slate-50"
                      >
                        <Eye size={16} />
                        Details
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="text-xs text-slate-500">
                      Payment:{" "}
                      <span className="font-semibold text-[#101D35]">
                        {order.paymentStatus || "UNPAID"}
                      </span>
                    </span>

                    <span className="text-xs text-slate-400">
                      {order.saleNo || orderId}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {selectedOrder && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedOrder(null)}
          >
            <div
              className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D9A441]">
                    Order Details
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-[#101D35]">
                    {selectedOrder.saleNo || "Order"}
                  </h2>
                </div>

                <button
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg px-3 py-1 text-2xl text-slate-400 hover:bg-slate-100"
                  aria-label="Close order details"
                >
                  &times;
                </button>
              </div>

              <div className="mt-6 space-y-4">
                {(selectedOrder.items || []).map((item, index) => (
                  <div
                    key={`${item.productId || item.name || index}`}
                    className="flex justify-between gap-4 border-b border-slate-100 pb-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#101D35]">
                        {item.name || item.productName || "Product"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Quantity: {item.quantity} × $
                        {Number(item.unitPrice || 0).toFixed(2)}
                      </p>
                    </div>

                    <p className="text-sm font-bold text-[#101D35]">
                      ${Number(item.subtotal || 0).toFixed(2)}
                    </p>
                  </div>
                ))}

                <div className="flex justify-between pt-2 text-base font-bold text-[#101D35]">
                  <span>Total</span>
                  <span>
                    ${Number(selectedOrder.totalAmount || 0).toFixed(2)}
                  </span>
                </div>

                {selectedOrder.notes && (
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      Delivery Information & Notes
                    </p>
                    <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                      {selectedOrder.notes}
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="mt-6 w-full rounded-xl bg-[#101D35] py-3 text-sm font-semibold text-white hover:bg-[#1c3155]"
              >
                Close
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
