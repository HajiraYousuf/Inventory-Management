"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { useCart } from "@/hooks/useCart";

interface ClientHeaderProps {
  title?: string;
  onMenuClick?: () => void;
}

export function ClientHeader({
  title = "Client Store",
  onMenuClick,
}: ClientHeaderProps) {
  const { totalItems } = useCart();

  return (
    <div className="relative">
      <Header title={title} onMenuClick={onMenuClick} />
      <Link
        href="/client/cart"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#2563EB] text-white text-sm font-semibold shadow-lg hover:bg-[#1d4ed8]"
      >
        <span>🛒 Cart</span>
        <span className="px-2 py-0.5 text-xs rounded-full bg-[#172554]">
          {totalItems}
        </span>
      </Link>
    </div>
  );
}