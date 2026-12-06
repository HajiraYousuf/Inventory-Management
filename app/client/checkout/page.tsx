
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Phone,
  Package,
  ShoppingBag,
  Loader2,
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

export default function CheckoutPage() {
  const router = useRouter();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("client_cart");

      if (savedCart) {
        const parsed: unknown = JSON.parse(savedCart);

        if (Array.isArray(parsed)) {
          setCart(parsed as CartItem[]);
        }
      }
    } catch {
      setCart([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
      ),
    [cart]
  );

  const total = subtotal;

  async function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!cart.length) {
      setError("Your cart is empty. Please add products first.");
      return;
    }

    if (!address.trim() || !phone.trim()) {
      setError("Please enter your delivery address and phone number.");
      return;
    }

    const invalidItem = cart.some(
      (item) =>
        !item.productId ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity <= 0
    );

    if (invalidItem) {
      setError("Your cart contains invalid items. Please update your cart.");
      return;
    }

    setLoading(true);

    try {
      const orderNotes = [
        `Delivery address: ${address.trim()}`,
        `Contact phone: ${phone.trim()}`,
        notes.trim() ? `Customer notes: ${notes.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          notes: orderNotes,
        }),
      });

      const data: {
        message?: string;
        error?: string;
        saleNo?: string;
      } = await response.json();

      
    if (response.status === 401) {
    const returnUrl = encodeURIComponent("/client/checkout");
    router.push(`/login?returnUrl=${returnUrl}`);
    return;
    }

    if (!response.ok) {
    throw new Error(
        data.error ||
        data.message ||
        "Unable to place your order. Please try again."
    );
    }


      localStorage.removeItem("client_cart");
      setCart([]);

      router.push("/client/orders?success=true");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!loaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#101D35]" />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-slate-100">
          <ShoppingBag className="h-9 w-9 text-[#101D35]" />
        </div>

        <h1 className="text-2xl font-bold text-[#101D35]">
          Your cart is empty
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Add some products to your cart before proceeding to checkout.
        </p>

        <Link
          href="/client/products"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#101D35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1c3155]"
        >
          Browse Products
          <ArrowRight size={17} />
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/client/cart"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#101D35]"
        >
          <ArrowLeft size={17} />
          Back to Cart
        </Link>

        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#D9A441]">
            Complete your purchase
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#101D35]">
            Checkout
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Enter your delivery information and review your order.
          </p>
        </div>

        <form
          onSubmit={handleCheckout}
          className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3"
        >
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100">
                  <MapPin className="h-5 w-5 text-[#101D35]" />
                </div>
                <div>
                  <h2 className="font-bold text-[#101D35]">
                    Delivery Information
                  </h2>
                  <p className="text-xs text-slate-500">
                    Where should we deliver your order?
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="address"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Delivery Address *
                  </label>
                  <textarea
                    id="address"
                    required
                    rows={3}
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="Enter your complete delivery address"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#101D35] focus:ring-2 focus:ring-[#101D35]/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="Enter your contact number"
                      className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#101D35] focus:ring-2 focus:ring-[#101D35]/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="notes"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Additional Notes
                    <span className="ml-2 font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>
                  <textarea
                    id="notes"
                    rows={3}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Any special delivery instructions?"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#101D35] focus:ring-2 focus:ring-[#101D35]/10"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100">
                  <Package className="h-5 w-5 text-[#101D35]" />
                </div>
                <div>
                  <h2 className="font-bold text-[#101D35]">
                    Order Items
                  </h2>
                  <p className="text-xs text-slate-500">
                    {cart.length} different product(s)
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {cart.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-7 w-7 text-slate-400" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-[#101D35]">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-bold text-[#101D35]">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <Link
                href="/client/cart"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#101D35] hover:text-[#D9A441]"
              >
                Edit Cart
                <ArrowRight size={15} />
              </Link>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#101D35]">
                Order Summary
              </h2>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between text-slate-500">
                  <span>Products</span>
                  <span>{cart.length}</span>
                </div>

                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between text-slate-500">
                  <span>Delivery</span>
                  <span className="font-medium text-[#D9A441]">
                    To be confirmed
                  </span>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <div className="flex justify-between text-base font-bold text-[#101D35]">
                    <span>Order Total</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Delivery charges, if applicable, are not included.
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || cart.length === 0}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#101D35] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1c3155] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Placing Order...
                  </>
                ) : (
                  <>
                    Place Order
                    <ArrowRight size={17} />
                  </>
                )}
              </button>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <ShieldCheck size={17} className="text-emerald-600" />
                  Your order is securely submitted
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <Truck size={17} className="text-[#D9A441]" />
                  Delivery details are included with your order
                </div>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
