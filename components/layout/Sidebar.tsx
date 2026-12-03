"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface NavItem {
  label: string;
  href: string;
  icon?: string;
}

interface SidebarProps {
  brandTitle: string;
  brandSubtitle?: string;
  items: NavItem[];
  className?: string;
}

export function Sidebar({
  brandTitle,
  brandSubtitle = "Inventory System",
  items,
  className,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "w-64 shrink-0 bg-[#172554] text-white flex flex-col min-h-screen",
        className
      )}
    >
      <div className="px-5 py-5 border-b border-white/10">
        <h2 className="text-lg font-bold tracking-tight text-white">
          {brandTitle}
        </h2>
        <p className="text-xs text-blue-200/80 mt-0.5">{brandSubtitle}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-[#2563EB] text-white shadow-sm"
                  : "text-blue-100 hover:bg-white/10 hover:text-white"
              )}
            >
              {item.icon && <span className="text-base">{item.icon}</span>}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}