import React from "react";
import {
  Package,
  AlertTriangle,
  DollarSign,
  ShoppingBag,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

export interface StatItem {
  title: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: "products" | "lowStock" | "revenue" | "purchases";
}

interface DashboardStatsProps {
  stats?: StatItem[];
}

const defaultStats: StatItem[] = [
  {
    title: "Total Products",
    value: "1,284",
    change: "+4.8% this month",
    isPositive: true,
    icon: "products",
  },
  {
    title: "Total Sales",
    value: "$48,920",
    change: "+12.4% vs last month",
    isPositive: true,
    icon: "revenue",
  },
  {
    title: "Total Purchases",
    value: "$21,450",
    change: "-2.1% restock spend",
    isPositive: true,
    icon: "purchases",
  },
  {
    title: "Low Stock Items",
    value: "14",
    change: "Needs reorder soon",
    isPositive: false,
    icon: "lowStock",
  },
];

function renderIcon(type: StatItem["icon"]) {
  switch (type) {
    case "products":
      return <Package className="h-5 w-5 text-[#2563EB]" />;
    case "revenue":
      return <DollarSign className="h-5 w-5 text-[#2563EB]" />;
    case "purchases":
      return <ShoppingBag className="h-5 w-5 text-[#172554]" />;
    case "lowStock":
      return <AlertTriangle className="h-5 w-5 text-amber-600" />;
  }
}

export default function DashboardStats({
  stats = defaultStats,
}: DashboardStatsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.title}
          className="rounded-2xl border border-slate-200/80 bg-[#FFFFFF] p-5 shadow-xs transition hover:border-blue-200 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              {stat.title}
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8FAFC] ring-1 ring-slate-200/70">
              {renderIcon(stat.icon)}
            </div>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2">
            <h3 className="text-2xl font-bold tracking-tight text-[#0F172A]">
              {stat.value}
            </h3>
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                stat.icon === "lowStock"
                  ? "bg-amber-50 text-amber-700"
                  : stat.isPositive
                    ? "bg-blue-50 text-[#2563EB]"
                    : "bg-rose-50 text-rose-700"
              }`}
            >
              {stat.isPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {stat.change}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}