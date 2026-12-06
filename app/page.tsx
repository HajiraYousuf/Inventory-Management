import ClientFooter from "@/components/client/ClientFooter";
import ClientNavbar from "@/components/client/ClientHeader";
import Home from "@/components/client/Home";

export default function HomePage() {
  return (
<div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <ClientNavbar />

      <main className="flex-1">
          <Home/>
      </main>

      <ClientFooter />
  </div>
  );
}