"use client";

import React from "react";
import { Sidebar, type NavItem } from "@/components/layout/Sidebar";

const CLIENT_NAV: NavItem[] = [
  { label: "Storefront", href: "/client", icon: "🛍️" },
  { label: "Cart", href: "/client/cart", icon: "🛒" },
  { label: "My Orders", href: "/client/orders", icon: "🧾" },
];

export function ClientSidebar() {
  return (
    <Sidebar
      brandTitle="Client Portal"
      brandSubtitle="Orders & Catalog"
      items={CLIENT_NAV}
    />
  );
}