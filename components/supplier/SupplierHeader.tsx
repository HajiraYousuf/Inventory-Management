
"use client";

import React from "react";
import { Header } from "@/components/layout/Header";

interface SupplierHeaderProps {
  title?: string;
  onMenuClick?: () => void;
}

export function SupplierHeader({
  title = "Supplier Dashboard",
  onMenuClick,
}: SupplierHeaderProps) {
  return (
    <Header
      title={title}
      onMenuClick={onMenuClick}
    />
  );
}
