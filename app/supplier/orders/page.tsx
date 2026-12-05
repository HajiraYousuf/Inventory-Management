
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Search,
  ShoppingBag,
  CalendarDays,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";

type PurchaseItem = {
  productName?: string;
  name?: string;
  quantity: number;
  unitPrice?: number;
  purchasePrice?: number;
  total?: number;
};

type Purchase = {
  _id?: string;
  id?: string;
  purchaseNumber?: string;
  reference?: string;
  status?: string;
  paymentStatus?: string;
  totalAmount?: number;
  total?: number;
  createdAt?: string;
  items?: PurchaseItem[];
  purchaseItems?: PurchaseItem[];
};

function getStatus(status?: string) {
  const value = (status || "PENDING").toUpperCase();

  if (["COMPLETED", "RECEIVED", "DELIVERED"].includes(value)) {
    return {
      label: "Completed",
      className: "bg-green-50 text-green-700",
      icon: CheckCircle2,
    };
  }

  if (["CANCELLED", "REJECTED"].includes(value)) {
    return {
      label: "Cancelled",
      className: "bg-red-50 text-red-700",
      icon: XCircle,
    };
  }

  return {
    label: "Pending",
    className: "bg-amber-50 text-amber-700",
    icon: Clock,
  };
}

export default function SupplierOrdersPage() {
  const [orders, setOrders] = useState<Purchase[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/purchases", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Failed to load your orders.");
      }

      const data: unknown = await response.json();

      if (Array.isArray(data)) {
        setOrders(data as Purchase[]);
      } else if (
        data &&
        typeof data === "object" &&
        "purchases" in data &&
        Array.isArray(data.purchases)
      ) {
        setOrders(data.purchases as Purchase[]);
      } else {
        setOrders([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = orders.filter((order) => {
    const reference =
      order.purchaseNumber || order.reference || order._id || order.id || "";

    return reference.toLowerCase().includes(search.toLowerCase());
  });

  const formatMoney = (amount: number) =>
    `$${Number(amount || 0).toLocaleString()}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
          <p className="mt-1 text-sm text-slate-500">
            View purchase orders assigned to your company.
          </p>
        </div>

        <button
          onClick={() => void fetchOrders()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Orders</p>
            <ShoppingBag className="text-blue-600" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {orders.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Pending Orders</p>
            <Clock className="text-amber-500" size={21} />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {orders.filter((order) =>
              ["PENDING", "PROCESSING"].includes(
                (order.status || "PENDING").toUpperCase()
              )
            ).length}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Purchase Orders</h2>
            <p className="mt-1 text-xs text-slate-500">
              Orders created by the administrator for you.
            </p>
          </div>

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 sm:w-64"
            />
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Package size={36} className="text-slate-300" />
            <p className="mt-3 font-medium text-slate-700">No orders found</p>
            <p className="mt-1 text-sm text-slate-500">
              Purchase orders created for you will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order, index) => {
                  const status = getStatus(order.status);
                  const StatusIcon = status.icon;
                  const items = order.items || order.purchaseItems || [];

                  return (
                    <tr
                      key={order._id || order.id || index}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {order.purchaseNumber ||
                          order.reference ||
                          `Purchase ${index + 1}`}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays size={15} />
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleDateString()
                            : "—"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {items.length} item(s)
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                        {formatMoney(order.totalAmount ?? order.total ?? 0)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                        >
                          <StatusIcon size={14} />
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
