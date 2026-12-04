
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Package,
  Boxes,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Search,
  RefreshCw,
  History,
  TrendingUp,
  TrendingDown,
  Activity,
} from "lucide-react";

interface InventoryProduct {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  minStock: number;
  unit: string;
  isActive: boolean;
  lowStock: boolean;
}

interface StockMovement {
  id: string;
  productId: string;
  userId: string;
  type: string;
  quantity: number;
  previousQty: number;
  newQty: number;
  reference: string | null;
  notes: string | null;
  createdAt: string;
  productName: string;
  productSku: string;
  userName: string;
  userEmail: string;
}

type FilterType = "ALL" | "LOW" | "IN_STOCK";

export default function InventoryPage() {
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchInventory = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch("/api/inventory", {
        cache: "no-store",
      });

      const data: {
        products?: InventoryProduct[];
        movements?: StockMovement[];
        message?: string;
      } = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load inventory");
      }

      setProducts(data.products ?? []);
      setMovements(data.movements ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchInventory();
  }, [fetchInventory]);

  const totalProducts = products.length;

  const totalStock = products.reduce(
    (total, product) => total + product.quantity,
    0
  );

  const lowStockProducts = products.filter(
    (product) => product.lowStock
  );

  const inStockProducts = products.filter(
    (product) => !product.lowStock && product.quantity > 0
  );

  const outOfStockProducts = products.filter(
    (product) => product.quantity === 0
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchMatch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.sku.toLowerCase().includes(search.toLowerCase());

      const filterMatch =
        filter === "ALL"
          ? true
          : filter === "LOW"
            ? product.lowStock
            : !product.lowStock && product.quantity > 0;

      return searchMatch && filterMatch;
    });
  }, [products, search, filter]);

  const formatDate = (date: string) => {
    if (!date) return "—";

    return new Date(date).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getMovementStyle = (type: string) => {
    const normalized = type.toUpperCase();

    if (["IN", "PURCHASE", "RESTOCK"].includes(normalized)) {
      return {
        label: "Stock In",
        className: "bg-emerald-50 text-emerald-700",
        icon: ArrowDownToLine,
      };
    }

    if (["OUT", "SALE"].includes(normalized)) {
      return {
        label: "Stock Out",
        className: "bg-red-50 text-red-700",
        icon: ArrowUpFromLine,
      };
    }

    return {
      label: type.replaceAll("_", " "),
      className: "bg-blue-50 text-blue-700",
      icon: Activity,
    };
  };

  const stats = [
    {
      title: "Total Products",
      value: totalProducts.toLocaleString(),
      description: "Products in inventory",
      icon: Package,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-700",
    },
    {
      title: "Total Stock",
      value: totalStock.toLocaleString(),
      description: "Total available units",
      icon: Boxes,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-700",
    },
    {
      title: "Low Stock",
      value: lowStockProducts.length.toLocaleString(),
      description: "Products need attention",
      icon: AlertTriangle,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-700",
    },
    {
      title: "Stock Movements",
      value: movements.length.toLocaleString(),
      description: "Recent stock activities",
      icon: History,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-700",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-[#741F35]" />
          <p className="mt-3 text-sm text-gray-500">
            Loading inventory...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Inventory Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor stock levels and track inventory movements.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchInventory(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchInventory()}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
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
                  <h2 className="mt-2 text-2xl font-bold text-gray-900">
                    {stat.value}
                  </h2>
                  <p className="mt-1 text-xs text-gray-400">
                    {stat.description}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${stat.iconBg}`}>
                  <Icon className={stat.iconColor} size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stock Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-emerald-600" size={20} />
            <h3 className="font-semibold text-gray-800">
              In Stock
            </h3>
          </div>
          <p className="mt-3 text-3xl font-bold text-gray-900">
            {inStockProducts.length}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Products with sufficient stock
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="text-amber-600" size={20} />
            <h3 className="font-semibold text-gray-800">
              Low Stock
            </h3>
          </div>
          <p className="mt-3 text-3xl font-bold text-amber-600">
            {lowStockProducts.length}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Products at or below minimum stock
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <TrendingDown className="text-red-600" size={20} />
            <h3 className="font-semibold text-gray-800">
              Out of Stock
            </h3>
          </div>
          <p className="mt-3 text-3xl font-bold text-red-600">
            {outOfStockProducts.length}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Products with zero quantity
          </p>
        </div>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-semibold text-gray-900">
              Stock Overview
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Current quantity for each product
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search product..."
                className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10 sm:w-56"
              />
            </div>

            <select
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as FilterType)
              }
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#741F35]"
            >
              <option value="ALL">All Products</option>
              <option value="LOW">Low Stock</option>
              <option value="IN_STOCK">In Stock</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Product</th>
                <th className="px-5 py-4 font-semibold">SKU</th>
                <th className="px-5 py-4 font-semibold">Quantity</th>
                <th className="px-5 py-4 font-semibold">Minimum Stock</th>
                <th className="px-5 py-4 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">
                        {product.name}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {product.sku || "—"}
                    </td>

                    <td className="px-5 py-4 font-semibold text-gray-900">
                      {product.quantity.toLocaleString()}{" "}
                      <span className="font-normal text-gray-500">
                        {product.unit}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {product.minStock}
                    </td>

                    <td className="px-5 py-4">
                      {product.quantity === 0 ? (
                        <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                          Out of Stock
                        </span>
                      ) : product.lowStock ? (
                        <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          In Stock
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
          Showing {filteredProducts.length} of {products.length} products
        </div>
      </div>

      {/* Stock Movement History */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <div className="flex items-center gap-2">
            <History size={20} className="text-[#741F35]" />
            <h2 className="font-semibold text-gray-900">
              Stock Movement History
            </h2>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Recent stock in, stock out and adjustment activities
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Product</th>
                <th className="px-5 py-4 font-semibold">Movement</th>
                <th className="px-5 py-4 font-semibold">Quantity</th>
                <th className="px-5 py-4 font-semibold">Stock Change</th>
                <th className="px-5 py-4 font-semibold">User</th>
                <th className="px-5 py-4 font-semibold">Date</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {movements.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No stock movements found.
                  </td>
                </tr>
              ) : (
                movements.map((movement) => {
                  const style = getMovementStyle(movement.type);
                  const MovementIcon = style.icon;

                  return (
                    <tr
                      key={movement.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-900">
                          {movement.productName}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {movement.productSku}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${style.className}`}
                        >
                          <MovementIcon size={13} />
                          {style.label}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-semibold text-gray-800">
                        {movement.quantity}
                      </td>

                      <td className="px-5 py-4 text-gray-600">
                        {movement.previousQty}{" "}
                        <span className="text-gray-400">→</span>{" "}
                        <span className="font-semibold text-gray-900">
                          {movement.newQty}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">
                          {movement.userName}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {movement.userEmail}
                        </p>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-gray-500">
                        {formatDate(movement.createdAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
          Showing latest {movements.length} movements
        </div>
      </div>
    </div>
  );
}
