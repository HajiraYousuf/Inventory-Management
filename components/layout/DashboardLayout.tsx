"use client";

import React, { useState } from "react";
import { Sidebar, type NavItem } from "./Sidebar";
import { Header } from "./Header";
import { Modal } from "@/components/ui/Modal";

interface DashboardLayoutProps {
  brandTitle: string;
  brandSubtitle?: string;
  headerTitle?: string;
  navItems: NavItem[];
  children: React.ReactNode;
}

export function DashboardLayout({
  brandTitle,
  brandSubtitle,
  headerTitle,
  navItems,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      <div className="hidden lg:block">
        <Sidebar
          brandTitle={brandTitle}
          brandSubtitle={brandSubtitle}
          items={navItems}
        />
      </div>

      <Modal
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={brandTitle}
      >
        <div className="space-y-1">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              {item.icon && <span>{item.icon}</span>}
              <span>{item.label}</span>
            </a>
          ))}
        </div>
      </Modal>

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          title={headerTitle || brandTitle}
          onMenuClick={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 space-y-6">{children}</main>
      </div>
    </div>
  );
}