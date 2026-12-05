
"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SupplierSidebar } from "@/components/supplier/SupplierSidebar";
import { SupplierHeader } from "@/components/supplier/SupplierHeader";
import { Loader2, Menu, X } from "lucide-react";

interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export default function SupplierLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function checkSupplier() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          router.replace("/login");
          return;
        }

        const data: unknown = await response.json();

        if (
          typeof data !== "object" ||
          data === null ||
          !("user" in data)
        ) {
          router.replace("/login");
          return;
        }

        const authUser = data.user;

        if (
          typeof authUser !== "object" ||
          authUser === null ||
          !("role" in authUser) ||
          authUser.role !== "SUPPLIER"
        ) {
          router.replace("/login");
          return;
        }

        if (mounted) {
          setUser(authUser as AuthUser);
          setLoading(false);
        }
      } catch (error) {
        console.error("SUPPLIER AUTH ERROR:", error);
        router.replace("/login");
      }
    }

    void checkSupplier();

    return () => {
      mounted = false;
    };
  }, [router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#741F35]" />
          <p className="text-sm font-medium text-gray-500">
            Checking supplier access...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8FA]">
      {/* Desktop Sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block lg:w-64">
        <SupplierSidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close sidebar overlay"
            className="absolute inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />

          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-xl">
            <div className="flex items-center justify-end border-b border-gray-100 p-3">
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <SupplierSidebar />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="min-h-screen lg:pl-64">
        <div className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-gray-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            aria-label="Open sidebar"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
          >
            <Menu size={21} />
          </button>

          <span className="font-bold text-[#741F35]">
            Supplier Portal
          </span>
        </div>

        <div className="sticky top-0 z-20 hidden lg:block">
          <SupplierHeader title="Supplier Workspace" />
        </div>

        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
