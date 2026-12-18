
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Headphones,
  Package,
  Laptop,
  Armchair,
  ShoppingBasket,
  Star,
  CheckCircle2,
  Monitor,
  Music,
  Boxes,
} from "lucide-react";

type Product = {
  id?: string;
  _id?: string;
  name: string;
  sku?: string;
  description?: string;
  image?: string;
  sellingPrice: number;
  quantity: number;
  unit?: string;
  isActive: boolean;
  categoryId?: string;
  category?: {
    name?: string;
  };
  categoryName?: string;
};

const benefits = [
  {
    title: "Quality Products",
    description: "Discover products selected for your everyday needs.",
    icon: ShieldCheck,
  },
  {
    title: "Easy Ordering",
    description: "Order your favorite products with ease.",
    icon: ShoppingBag,
  },
  {
    title: "Reliable Service",
    description: "Enjoy a convenient shopping experience.",
    icon: Truck,
  },
  {
    title: "Customer Support",
    description: "We are here whenever you need assistance.",
    icon: Headphones,
  },
];

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(price || 0);

function getCategoryIcon(name: string) {
  const category = name.toLowerCase();

  if (category.includes("electronic")) return Laptop;
  if (category.includes("computer")) return Monitor;
  if (category.includes("furniture")) return Armchair;
  if (category.includes("grocery")) return ShoppingBasket;
  if (category.includes("audio")) return Music;

  return Package;
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/products", {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load products.");
        }

        const data: unknown = await response.json();

        const result = Array.isArray(data)
          ? data
          : typeof data === "object" &&
              data !== null &&
              "products" in data &&
              Array.isArray(data.products)
            ? data.products
            : [];

        if (mounted) {
          setProducts(
            (result as Product[]).filter(
              (product) => product.isActive === true
            )
          );
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProducts();

    return () => {
      mounted = false;
    };
  }, []);

  // Dynamic categories from database products
  const categories = useMemo(() => {
    const uniqueCategories = new Map<string, string>();

    products.forEach((product) => {
      const name =
        product.category?.name ||
        product.categoryName ||
        "Uncategorized";

      if (!uniqueCategories.has(name)) {
        uniqueCategories.set(name, name);
      }
    });

    return Array.from(uniqueCategories.values());
  }, [products]);

  // Show only 3 products on homepage
  const featuredProducts = products.slice(0, 3);

  return (
    <main className="overflow-hidden bg-white">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#101D35]">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#D9A441]/10 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-[#E8C477]">
              <Star size={14} />
              YOUR SHOPPING EXPERIENCE STARTS HERE
            </div>

            <h1 className="max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Everything You Need,
              <span className="block text-[#D9A441]">
                All in One Place.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-slate-300">
              Explore our collection, discover your favorite products,
              and enjoy a simple and convenient shopping experience.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/client/products"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D9A441] px-6 py-3.5 text-sm font-bold text-[#101D35] shadow-lg transition hover:-translate-y-1 hover:bg-[#e7b953]"
              >
                Explore Products
                <ArrowRight size={18} />
              </Link>

              <Link
                href="/client/orders"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                My Orders
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-6 text-sm text-slate-300">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#D9A441]" />
                Quality Products
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#D9A441]" />
                Easy Shopping
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-5 rounded-[40px] bg-[#D9A441]/20 blur-2xl" />

            <div className="relative rounded-[30px] border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-sm">
              <div className="rounded-2xl bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-400">
                      YOUR SHOPPING DESTINATION
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-[#101D35]">
                      Discover More
                    </h3>
                  </div>

                  <div className="rounded-xl bg-amber-50 p-3 text-[#D9A441]">
                    <ShoppingBag size={25} />
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-blue-50 p-5">
                    <Laptop size={34} className="text-blue-700" />
                    <p className="mt-4 text-sm font-bold text-[#101D35]">
                      Electronics
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Explore technology
                    </p>
                  </div>

                  <div className="rounded-2xl bg-amber-50 p-5">
                    <Armchair size={34} className="text-amber-700" />
                    <p className="mt-4 text-sm font-bold text-[#101D35]">
                      Furniture
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Comfort for your space
                    </p>
                  </div>

                  <div className="col-span-2 flex items-center justify-between rounded-2xl bg-[#101D35] p-5">
                    <div>
                      <p className="text-xs text-slate-300">
                        YOUR NEXT PURCHASE
                      </p>
                      <p className="mt-1 text-lg font-bold text-white">
                        Starts Here.
                      </p>
                    </div>
                    <Package size={38} className="text-[#D9A441]" />
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-xl">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <Truck size={23} />
              </div>
              <div>
                <p className="text-sm font-bold text-[#101D35]">
                  Easy Ordering
                </p>
                <p className="text-xs text-slate-500">
                  Shop with convenience
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <div
                key={benefit.title}
                className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#101D35] text-[#D9A441]">
                  <Icon size={23} />
                </div>

                <div>
                  <h3 className="font-bold text-[#101D35]">
                    {benefit.title}
                  </h3>
                  <p className="mt-1 text-xs leading-6 text-slate-500">
                    {benefit.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* DYNAMIC CATEGORIES */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#D9A441]">
              Browse Collection
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-[#101D35]">
              Explore Categories
            </h2>
            <p className="mt-3 text-sm text-slate-500">
              Discover our available product categories.
            </p>
          </div>

          <Link
            href="/client/products"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#101D35] transition hover:text-[#D9A441]"
          >
            View All Products
            <ArrowRight size={17} />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-48 animate-pulse rounded-2xl bg-slate-100"
              />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 py-12 text-center">
            <Boxes className="mx-auto text-slate-400" size={35} />
            <p className="mt-3 font-semibold text-slate-700">
              No categories available
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const Icon = getCategoryIcon(category);

              return (
                <Link
                  href={`/client/products?category=${encodeURIComponent(category)}`}
                  key={category}
                  className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#D9A441]/60 hover:shadow-xl"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F5F1E8] text-[#101D35] transition group-hover:scale-105">
                    <Icon size={31} />
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-[#101D35]">
                    {category}
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Explore our {category.toLowerCase()} collection.
                  </p>

                  <div className="mt-6 flex items-center gap-2 text-sm font-bold text-[#101D35] transition group-hover:text-[#D9A441]">
                    Explore Category
                    <ArrowRight size={17} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* FEATURED PRODUCTS - ONLY 3 */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#D9A441]">
                Our Collection
              </p>
              <h2 className="mt-2 text-3xl font-extrabold text-[#101D35]">
                Featured Products
              </h2>
              <p className="mt-3 text-sm text-slate-500">
                Explore some of our available products.
              </p>
            </div>

            <Link
              href="/client/products"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#101D35] transition hover:text-[#D9A441]"
            >
              View All Products
              <ArrowRight size={17} />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-80 animate-pulse rounded-2xl bg-slate-200"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
              {error}
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
              <Package className="mx-auto text-slate-400" size={38} />
              <p className="mt-3 font-semibold text-slate-700">
                No products available yet
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Products will appear here when they are added.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.map((product) => {
                const stockAvailable = product.quantity > 0;
                const category =
                  product.category?.name ||
                  product.categoryName ||
                  "Uncategorized";

                return (
                  <article
                    key={product.id || product._id || product.sku}
                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-[#D9A441]/50 hover:shadow-xl"
                  >
                    <div className="relative flex h-56 items-center justify-center overflow-hidden bg-slate-100">
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <Package
                          size={60}
                          strokeWidth={1.2}
                          className="text-slate-400"
                        />
                      )}

                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#101D35] shadow-sm">
                        {category}
                      </span>

                      <span
                        className={`absolute right-3 top-3 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                          stockAvailable
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {stockAvailable ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>

                    <div className="p-5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {product.sku || "Product"}
                      </p>

                      <h3 className="mt-2 line-clamp-1 text-lg font-bold text-[#101D35]">
                        {product.name}
                      </h3>

                      <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
                        {product.description ||
                          "Quality product available to order."}
                      </p>

                      <div className="mt-4 flex items-end justify-between">
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Price
                          </p>
                          <p className="mt-1 text-xl font-extrabold text-[#101D35]">
                            {formatPrice(Number(product.sellingPrice) || 0)}
                          </p>
                        </div>

                        <p className="text-xs text-slate-500">
                          {product.quantity} {product.unit || "items"}
                        </p>
                      </div>

                      <Link
                        href="/client/products"
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#101D35] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1b3155]"
                      >
                        View Product
                        <ArrowRight size={17} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="relative overflow-hidden rounded-3xl bg-[#101D35] px-7 py-12 sm:px-12 lg:flex lg:items-center lg:justify-between">
          <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-[#D9A441]/10 blur-2xl" />

          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#D9A441]">
              Start Shopping Today
            </p>
            <h2 className="mt-3 max-w-xl text-3xl font-extrabold text-white">
              Ready to Find What You Need?
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-7 text-slate-300">
              Browse our products and enjoy a simple shopping experience.
            </p>
          </div>

          <Link
            href="/client/products"
            className="relative mt-8 inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#D9A441] px-6 py-4 text-sm font-bold text-[#101D35] transition hover:bg-[#e7b953] lg:mt-0"
          >
            Start Shopping
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  );
}
