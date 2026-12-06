import type { ReactNode } from "react";
import ClientFooter from "@/components/client/ClientFooter";
import ClientNavbar from "@/components/client/ClientHeader";

export default function ClientLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <ClientNavbar />

      <main className="flex-1">{children}</main>

      <ClientFooter />
    </div>
  );
}