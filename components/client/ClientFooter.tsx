import Link from "next/link";
import {
  Package,
  Mail,
  MapPin,
  Phone,
  Globe,
  MessageCircle,
} from "lucide-react";

export default function ClientFooter() {
  return (
    <footer className="mt-20 bg-[#101D35] text-white">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-14 md:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div>
          <Link href="/client" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
              <Package size={24} className="text-[#D9A441]" />
            </div>
            <span className="text-2xl font-bold">
              Inventory<span className="text-[#D9A441]">.</span>
            </span>
          </Link>

          <p className="mt-5 max-w-xs text-sm leading-7 text-slate-300">
            Your trusted shopping destination. Discover quality products and
            enjoy a simple, convenient shopping experience.
          </p>

          <div className="mt-5 flex gap-3">
            {[Globe, Mail, MessageCircle].map((Icon, index) => (
              <div
                key={index}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-200 transition hover:bg-[#D9A441] hover:text-[#101D35]"
              >
                <Icon size={17} />
              </div>
            ))}
          </div>
        </div>

        {/* Quick links */}
        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider text-white">
            Quick Links
          </h3>
          <div className="flex flex-col gap-3 text-sm text-slate-300">
            <Link className="transition hover:text-[#D9A441]" href="/client">
              Home
            </Link>
            <Link
              className="transition hover:text-[#D9A441]"
              href="/client/products"
            >
              Browse Products
            </Link>
            <Link
              className="transition hover:text-[#D9A441]"
              href="/client/orders"
            >
              My Orders
            </Link>
            <Link
              className="transition hover:text-[#D9A441]"
              href="/client/payments"
            >
              Payments
            </Link>
          </div>
        </div>

        {/* Customer service */}
        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider text-white">
            Customer Service
          </h3>
          <div className="flex flex-col gap-3 text-sm text-slate-300">
            <Link
              className="transition hover:text-[#D9A441]"
              href="/client/profile"
            >
              My Account
            </Link>
            <Link
              className="transition hover:text-[#D9A441]"
              href="/client/notifications"
            >
              Notifications
            </Link>
            <Link
              className="transition hover:text-[#D9A441]"
              href="/client/orders"
            >
              Order Tracking
            </Link>
          </div>
        </div>

        {/* Contact */}
        <div>
          <h3 className="mb-5 text-sm font-bold uppercase tracking-wider text-white">
            Contact Us
          </h3>

          <div className="flex flex-col gap-4 text-sm text-slate-300">
            <p className="flex items-center gap-3">
              <MapPin size={18} className="shrink-0 text-[#D9A441]" />
              Hargeisa, Somaliland
            </p>
            <p className="flex items-center gap-3">
              <Mail size={18} className="shrink-0 text-[#D9A441]" />
              support@inventory.com
            </p>
            <p className="flex items-center gap-3">
              <Phone size={18} className="shrink-0 text-[#D9A441]" />
              Customer Support
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-6 py-5 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} Inventory. All rights reserved.</p>
          <p>Quality Products. Convenient Shopping.</p>
        </div>
      </div>
    </footer>
  );
}