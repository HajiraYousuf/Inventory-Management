
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Menu,
  X,
  ShoppingCart,
  Bell,
  UserRound,
  Package,
  Home,
  CreditCard,
  ChevronDown,
  LogIn,
  UserPlus,
  LogOut,
  AlertTriangle,
} from "lucide-react";

type CartItem = {
  productId?: string;
  id?: string;
  _id?: string;
  quantity?: number;
};

type AuthResponse = {
  user?: {
    role?: string;
  };
  role?: string;
};

const navLinks = [
  { name: "Home", href: "/", icon: Home },
  { name: "Products", href: "/client/products", icon: Package },
  { name: "My Orders", href: "/client/orders", icon: ShoppingCart },
  { name: "Payments", href: "/client/payments", icon: CreditCard },
];

export default function ClientNavbar() {
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const [loggingOut, setLoggingOut] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  // Count distinct products, not total quantities.
  const updateCartCount = useCallback(() => {
    try {
      const savedCart = localStorage.getItem("client_cart");

      if (!savedCart) {
        setCartCount(0);
        return;
      }

      const parsed: unknown = JSON.parse(savedCart);

      if (!Array.isArray(parsed)) {
        setCartCount(0);
        return;
      }

      const productIds = parsed
        .map((item: CartItem) => item.productId ?? item.id ?? item._id)
        .filter(
          (id): id is string =>
            typeof id === "string" && id.trim().length > 0
        );

      setCartCount(new Set(productIds).size);
    } catch (error) {
      console.error("CART COUNT ERROR:", error);
      setCartCount(0);
    }
  }, []);

  // Check client login and listen for cart changes.
  useEffect(() => {
    let active = true;

    async function checkLogin() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!active) return;

        if (!response.ok) {
          setIsLoggedIn(false);
          return;
        }

        const data: AuthResponse = await response.json();

        const role = (data.user?.role ?? data.role ?? "").toUpperCase();

        setIsLoggedIn(role === "CLIENT");
      } catch (error) {
        console.error("AUTH CHECK ERROR:", error);

        if (active) {
          setIsLoggedIn(false);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    checkLogin();
    updateCartCount();

    // Other browser tabs.
    window.addEventListener("storage", updateCartCount);

    // Product page and Cart page in this same tab.
    window.addEventListener("cart-updated", updateCartCount);

    return () => {
      active = false;
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cart-updated", updateCartCount);
    };
  }, [updateCartCount]);

  // Close menus after navigating to another page.
  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  // Logout confirmation action.
  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      setIsLoggedIn(false);
      setProfileOpen(false);
      setMobileOpen(false);
      setShowLogoutModal(false);

      window.location.href = "/login";
    } catch (error) {
      console.error("LOGOUT ERROR:", error);
      setLogoutError("Unable to logout. Please try again.");
      setLoggingOut(false);
    }
  }

  function openLogoutModal() {
    setLogoutError("");
    setProfileOpen(false);
    setMobileOpen(false);
    setShowLogoutModal(true);
  }

  function closeLogoutModal() {
    if (loggingOut) return;

    setShowLogoutModal(false);
    setLogoutError("");
  }

  function isActive(href: string) {
    return href === "/"
      ? pathname === href
      : pathname.startsWith(href);
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

          {/* Logo */}
          <Link href="/client" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101D35] text-white">
              <Package size={24} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#101D35]">
                Inventory<span className="text-[#D9A441]">.</span>
              </h1>

              <p className="text-[10px] font-medium uppercase tracking-[2px] text-slate-400">
                Shopping Portal
              </p>
            </div>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks
              .filter(
                (link) =>
                  isLoggedIn ||
                  (link.href !== "/client/orders" &&
                    link.href !== "/client/payments")
              )
              .map((link) => {
                const Icon = link.icon;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                      isActive(link.href)
                        ? "bg-[#101D35] text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-[#101D35]"
                    }`}
                  >
                    <Icon size={17} />
                    {link.name}
                  </Link>
                );
              })}
          </nav>

          {/* Desktop right actions */}
          <div className="hidden items-center gap-2 lg:flex">

            {/* Cart */}
            <Link
              href="/client/cart"
              aria-label={`Shopping cart, ${cartCount} different products`}
              className={`relative rounded-xl p-3 transition ${
                isActive("/client/cart")
                  ? "bg-slate-100 text-[#101D35]"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#101D35]"
              }`}
            >
              <ShoppingCart size={21} />

              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D9A441] px-1 text-[10px] font-bold text-[#101D35] ring-2 ring-white">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>

            {/* Guest actions */}
            {!authLoading && !isLoggedIn && (
              <>
                <Link
                  href="/login"
                  className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-[#101D35] transition hover:bg-slate-100"
                >
                  <LogIn size={17} />
                  Login
                </Link>

                <Link
                  href="/register"
                  className="flex items-center gap-2 rounded-lg bg-[#101D35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1c3155]"
                >
                  <UserPlus size={17} />
                  Register
                </Link>
              </>
            )}

            {/* Logged-in client actions */}
            {!authLoading && isLoggedIn && (
              <>
                <Link
                  href="/client/notifications"
                  aria-label="Notifications"
                  className="rounded-xl p-3 text-slate-600 transition hover:bg-slate-100 hover:text-[#101D35]"
                >
                  <Bell size={21} />
                </Link>

                <div className="relative ml-2">
                  <button
                    type="button"
                    onClick={() =>
                      setProfileOpen((previous) => !previous)
                    }
                    aria-expanded={profileOpen}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 transition hover:bg-slate-50"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#101D35] text-white">
                      <UserRound size={17} />
                    </div>

                    <span className="text-sm font-semibold text-[#101D35]">
                      Account
                    </span>

                    <ChevronDown
                      size={15}
                      className="text-slate-500"
                    />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 top-12 z-50 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                      <Link
                        href="/client/profile"
                        onClick={() => setProfileOpen(false)}
                        className="block rounded-lg px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
                      >
                        My Profile
                      </Link>

                      <Link
                        href="/client/notifications"
                        onClick={() => setProfileOpen(false)}
                        className="block rounded-lg px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Notifications
                      </Link>

                      <button
                        type="button"
                        onClick={openLogoutModal}
                        className="flex w-full items-center gap-2 rounded-lg px-4 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut size={16} />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() =>
              setMobileOpen((previous) => !previous)
            }
            className="rounded-lg p-2 text-[#101D35] hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={25} /> : <Menu size={25} />}
          </button>
        </div>

        {/* Mobile navigation */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <nav className="flex flex-col gap-1">
              {navLinks
                .filter(
                  (link) =>
                    isLoggedIn ||
                    (link.href !== "/client/orders" &&
                      link.href !== "/client/payments")
                )
                .map((link) => {
                  const Icon = link.icon;

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold ${
                        isActive(link.href)
                          ? "bg-[#101D35] text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <Icon size={19} />
                      {link.name}
                    </Link>
                  );
                })}

              <div className="my-2 border-t border-slate-200" />

              {/* Mobile Cart */}
              <Link
                href="/client/cart"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-lg px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                <span className="flex items-center gap-3">
                  <ShoppingCart size={19} />
                  My Cart
                </span>

                {cartCount > 0 && (
                  <span className="rounded-full bg-[#D9A441] px-2 py-0.5 text-xs font-bold text-[#101D35]">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>

              {/* Mobile Guest actions */}
              {!authLoading && !isLoggedIn && (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <LogIn size={19} />
                    Login
                  </Link>

                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-lg bg-[#101D35] px-4 py-3 text-sm font-semibold text-white"
                  >
                    <UserPlus size={19} />
                    Register
                  </Link>
                </>
              )}

              {/* Mobile Logged-in actions */}
              {!authLoading && isLoggedIn && (
                <>
                  <Link
                    href="/client/notifications"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <Bell size={19} />
                    Notifications
                  </Link>

                  <Link
                    href="/client/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <UserRound size={19} />
                    My Profile
                  </Link>

                  <button
                    type="button"
                    onClick={openLogoutModal}
                    className="flex items-center gap-3 rounded-lg px-4 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={19} />
                    Logout
                  </button>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !loggingOut
            ) {
              closeLogoutModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="client-logout-title"
            className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertTriangle size={25} />
              </div>

              <button
                type="button"
                onClick={closeLogoutModal}
                disabled={loggingOut}
                aria-label="Close confirmation"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <h2
              id="client-logout-title"
              className="mt-5 text-xl font-bold text-[#101D35]"
            >
              Confirm Logout
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to sign out of your account?
              You will need to login again to access your account.
            </p>

            {logoutError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
              >
                {logoutError}
              </p>
            )}

            {/* Modal Actions */}
            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={loggingOut}
                onClick={closeLogoutModal}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut size={16} />
                {loggingOut ? "Logging out..." : "Confirm Logout"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
