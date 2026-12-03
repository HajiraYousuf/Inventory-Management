"use client";

import React from "react";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";

const SUPPLIER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/supplier", icon: "📊" },
  { label: "Supply Orders", href: "/supplier/orders", icon: "📥" },
  { label: "Catalog", href: "/supplier/products", icon: "📦" },
];

export function SupplierSidebar() {
  return (
    <Sidebar
      brandTitle="Supplier Portal"
      brandSubtitle="Supply Operations"
      items={SUPPLIER_NAV}
    />
  );
}