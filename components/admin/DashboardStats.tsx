
"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Package,
  AlertTriangle,
  DollarSign,
  ShoppingBag,
  RefreshCw,
} from "lucide-react";

interface Product {
  quantity?: number;
  minStock?: number;
  isActive?: boolean;
}

interface Sale {
  totalAmount?: number;
  status?: string;
}

interface Purchase {
  totalAmount?: number;
}

interface Stats {
  totalProducts: number;
  totalSales: number;
  totalPurchases: number;
  lowStockItems: number;
}

const initialStats: Stats = {
  totalProducts: 0,
  totalSales: 0,
  totalPurchases: 0,
  lowStockItems: 0,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractArray<T>(data: unknown, key: string): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (isRecord(data) && Array.isArray(data[key])) {
    return data[key] as T[];
  }

  return [];
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function DashboardStats() {
  const [stats, setStats] = useState<Stats>(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [productsResponse, salesResponse, purchasesResponse] =
        await Promise.all([
          fetch("/api/products", { cache: "no-store" }),
          fetch("/api/sales", { cache: "no-store" }),
          fetch("/api/purchases", { cache: "no-store" }),
        ]);

      if (!productsResponse.ok) {
        throw new Error("Failed to load products");
      }

      if (!salesResponse.ok) {
        throw new Error("Failed to load sales");
      }

      if (!purchasesResponse.ok) {
        throw new Error("Failed to load purchases");
      }

      const [productsData, salesData, purchasesData]: [
        unknown,
        unknown,
        unknown
      ] = await Promise.all([
        productsResponse.json(),
        salesResponse.json(),
        purchasesResponse.json(),
      ]);

      // Products API-gaagu wuxuu soo celiyaa Array toos ah.
      // extractArray wuxuu aqbalayaa Array ama { products: [] }.
      const products = extractArray<Product>(
        productsData,
        "products"
      );

      const sales = extractArray<Sale>(
        salesData,
        "sales"
      );

      const purchases = extractArray<Purchase>(
        purchasesData,
        "purchases"
      );

      // Active products oo keliya
      const activeProducts = products.filter(
        (product) => product.isActive === true
      );

      // Low stock: quantity <= minStock
      const lowStockItems = activeProducts.filter((product) => {
        const quantity = Number(product.quantity);
        const minStock = Number(product.minStock);

        return (
          Number.isFinite(quantity) &&
          Number.isFinite(minStock) &&
          quantity <= minStock
        );
      });

      // Completed sales oo keliya
      const completedSales = sales.filter(
        (sale) => sale.status?.toUpperCase() === "COMPLETED"
      );

      const totalSales = completedSales.reduce(
        (sum, sale) => sum + (Number(sale.totalAmount) || 0),
        0
      );

      const totalPurchases = purchases.reduce(
        (sum, purchase) =>
          sum + (Number(purchase.totalAmount) || 0),
        0
      );

      setStats({
        totalProducts: activeProducts.length,
        totalSales,
        totalPurchases,
        lowStockItems: lowStockItems.length,
      });
    } catch (err) {
      console.error("DASHBOARD STATS ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to load dashboard statistics"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  const statCards = [
    {
      title: "Total Products",
      value: stats.totalProducts.toLocaleString(),
      description: "Active products",
      icon: Package,
      iconClass: "bg-purple-100 text-purple-700",
    },
    {
      title: "Total Sales",
      value: formatCurrency(stats.totalSales),
      description: "Completed sales",
      icon: DollarSign,
      iconClass: "bg-green-100 text-green-700",
    },
    {
      title: "Total Purchases",
      value: formatCurrency(stats.totalPurchases),
      description: "Recorded purchases",
      icon: ShoppingBag,
      iconClass: "bg-blue-100 text-blue-700",
    },
    {
      title: "Low Stock Items",
      value: stats.lowStockItems.toLocaleString(),
      description: "Products needing restock",
      icon: AlertTriangle,
      iconClass: "bg-orange-100 text-orange-700",
    },
  ];

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Business Overview
          </h2>
          <p className="text-sm text-gray-500">
            Live statistics from your inventory records
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchStats()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Stats
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchStats()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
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
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.iconClass}`}
                >
                  <Icon size={20} />
                </div>
              </div>

              <div className="mt-4">
                <h3 className="text-2xl font-bold text-gray-900">
                  {loading ? "..." : card.value}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  {card.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
