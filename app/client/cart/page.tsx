
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  Trash2,
  Package,
  ShoppingBag,
  ShieldCheck,
  Truck,
} from "lucide-react";

type CartItem = {
  productId: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
};

type AuthResponse = {
  user?: {
    role?: string;
    userId?: string;
    id?: string;
  };
  data?: {
    user?: {
      role?: string;
      userId?: string;
      id?: string;
    };
  };
  role?: string;
  userId?: string;
  success?: boolean;
};

type AuthStatus = "checking" | "allowed" | "denied";

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);

export default function ClientCartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [authStatus, setAuthStatus] =
    useState<AuthStatus>("checking");

  // CHECK AUTHENTICATION
  useEffect(() => {
    let active = true;

    async function checkAuthentication() {
      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!active) return;

        if (response.status === 401) {
          window.location.replace(
            "/login?returnUrl=%2Fcart"
          );
          return;
        }

        if (!response.ok) {
          setAuthStatus("denied");
          return;
        }

        const data: AuthResponse = await response.json();

        const user =
          data.user ??
          data.data?.user;

        const role = (
          user?.role ??
          data.role ??
          ""
        ).toUpperCase();

        if (role !== "CLIENT") {
          if (!role) {
            window.location.replace(
              "/login?returnUrl=%2Fcart"
            );
            return;
          }

          setAuthStatus("denied");
          return;
        }

        setAuthStatus("allowed");
      } catch (error: unknown) {
        console.error("CART AUTH ERROR:", error);

        if (active) {
          setAuthStatus("denied");
        }
      }
    }

    checkAuthentication();

    return () => {
      active = false;
    };
  }, []);

  // LOAD CART ONLY AFTER CLIENT AUTHENTICATION
  useEffect(() => {
    if (authStatus !== "allowed") return;

    try {
      const savedCart = localStorage.getItem("client_cart");

      if (savedCart) {
        const parsed: unknown = JSON.parse(savedCart);

        if (Array.isArray(parsed)) {
          const validItems = parsed.filter(
            (item): item is CartItem =>
              typeof item === "object" &&
              item !== null &&
              typeof item.productId === "string" &&
              typeof item.name === "string" &&
              typeof item.price === "number" &&
              typeof item.quantity === "number"
          );

          setCart(validItems);
        }
      }
    } catch (error: unknown) {
      console.error("CART LOAD ERROR:", error);
      setCart([]);
    } finally {
      setLoaded(true);
    }
  }, [authStatus]);

  // SAVE CART
  useEffect(() => {
    if (!loaded || authStatus !== "allowed") return;

    localStorage.setItem("client_cart", JSON.stringify(cart));

    window.dispatchEvent(new Event("cart-updated"));
  }, [cart, loaded, authStatus]);

  // UPDATE QUANTITY
  const updateQuantity = (
    productId: string,
    amount: number
  ) => {
    setCart((current) =>
      current.map((item) =>
        item.productId === productId
          ? {
              ...item,
              quantity: Math.max(
                1,
                item.quantity + amount
              ),
            }
          : item
      )
    );
  };

  // REMOVE ITEM
  const removeItem = (productId: string) => {
    setCart((current) =>
      current.filter(
        (item) => item.productId !== productId
      )
    );
  };

  // CLEAR CART
  const clearCart = () => {
    setCart([]);
  };

  const subtotal = cart.reduce(
    (total, item) =>
      total + item.price * item.quantity,
    0
  );

  const total = subtotal;

  // AUTHENTICATION / LOADING SCREEN
  if (
    authStatus === "checking" ||
    (authStatus === "allowed" && !loaded)
  ) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#101D35]" />

          <p className="mt-4 text-sm text-slate-500">
            Verifying your account...
          </p>
        </div>
      </div>
    );
  }

  // ACCESS DENIED
  if (authStatus === "denied") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#F8FAFC] px-6">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <ShieldCheck
            size={48}
            className="mx-auto text-red-500"
          />

          <h1 className="mt-5 text-2xl font-bold text-[#101D35]">
            Access Denied
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Your account does not have permission to access
            the shopping cart. Only Client accounts can use
            this page.
          </p>

          <Link
            href="/"
            className="mt-7 inline-flex items-center justify-center rounded-xl bg-[#101D35] px-6 py-3 font-bold text-white transition hover:bg-[#1b3155]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  // CART PAGE
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* PAGE HEADER */}
      <section className="bg-[#101D35] px-6 py-12">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#D9A441]">
            Your Shopping
          </p>

          <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
            My Shopping Cart
          </h1>

          <p className="mt-3 text-sm text-slate-300">
            Review your selected products before checkout.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-12">
        {cart.length === 0 ? (
          /* EMPTY CART */
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-20 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 text-[#101D35]">
              <ShoppingCart size={38} />
            </div>

            <h2 className="mt-6 text-2xl font-bold text-[#101D35]">
              Your Cart is Empty
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
              You haven't added any products yet. Explore
              our collection and find something you need.
            </p>

            <Link
              href="/client/products"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#101D35] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#1b3155]"
            >
              <ShoppingBag size={18} />
              Browse Products
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <>
            {/* CART HEADER */}
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-[#101D35]">
                  Cart Items
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {cart.length} different product(s) in your cart
                </p>
              </div>

              <button
                type="button"
                onClick={clearCart}
                className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 transition hover:text-red-700"
              >
                <Trash2 size={17} />
                Clear Cart
              </button>
            </div>

            <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
              {/* CART ITEMS */}
              <div className="space-y-4">
                {cart.map((item) => (
                  <div
                    key={item.productId}
                    className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                  >
                    {/* PRODUCT IMAGE */}
                    <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:w-28">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package
                          size={38}
                          className="text-slate-400"
                          strokeWidth={1.3}
                        />
                      )}
                    </div>

                    {/* PRODUCT INFORMATION */}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-bold text-[#101D35]">
                        {item.name}
                      </h3>

                      <p className="mt-2 text-sm font-semibold text-[#D9A441]">
                        {formatPrice(item.price)} / unit
                      </p>

                      <p className="mt-2 text-sm text-slate-500">
                        Total:{" "}
                        <span className="font-bold text-[#101D35]">
                          {formatPrice(
                            item.price * item.quantity
                          )}
                        </span>
                      </p>
                    </div>

                    {/* QUANTITY CONTROLS */}
                    <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                      <div className="flex items-center rounded-xl border border-slate-200">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, -1)
                          }
                          disabled={item.quantity <= 1}
                          className="p-2.5 text-slate-600 transition hover:text-[#101D35] disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={16} />
                        </button>

                        <span className="min-w-9 text-center text-sm font-bold text-[#101D35]">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.productId, 1)
                          }
                          className="p-2.5 text-slate-600 transition hover:text-[#101D35]"
                          aria-label="Increase quantity"
                        >
                          <Plus size={16} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          removeItem(item.productId)
                        }
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-500 transition hover:text-red-700"
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    </div>
                  </div>
                ))}

                <Link
                  href="/client/products"
                  className="inline-flex items-center gap-2 pt-3 text-sm font-bold text-[#101D35] transition hover:text-[#D9A441]"
                >
                  <ArrowLeft size={17} />
                  Continue Shopping
                </Link>
              </div>

              {/* ORDER SUMMARY */}
              <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
                <h2 className="text-xl font-bold text-[#101D35]">
                  Order Summary
                </h2>

                <div className="mt-7 space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">
                      Items (
                      {cart.reduce(
                        (sum, item) => sum + item.quantity,
                        0
                      )}
                      )
                    </span>

                    <span className="font-semibold text-[#101D35]">
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">
                      Shipping
                    </span>

                    <span className="font-semibold text-emerald-600">
                      Calculated later
                    </span>
                  </div>

                  <div className="border-t border-slate-200 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101D35]">
                        Subtotal
                      </span>

                      <span className="text-2xl font-extrabold text-[#101D35]">
                        {formatPrice(total)}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  href="/client/checkout"
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#101D35] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#1b3155]"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </Link>

                <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
                  <div className="flex items-center gap-3">
                    <ShieldCheck
                      size={19}
                      className="text-[#D9A441]"
                    />

                    <p className="text-xs text-slate-500">
                      Secure order processing
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Truck
                      size={19}
                      className="text-[#D9A441]"
                    />

                    <p className="text-xs text-slate-500">
                      Order status updates
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
