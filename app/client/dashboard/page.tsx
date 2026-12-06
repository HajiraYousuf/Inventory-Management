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
} from "lucide-react";

const categories = [
  {
    name: "Electronics",
    description: "Technology for everyday life",
    icon: Laptop,
    color: "bg-blue-50 text-blue-700",
  },
  {
    name: "Furniture",
    description: "Comfort for your workspace",
    icon: Armchair,
    color: "bg-amber-50 text-amber-700",
  },
  {
    name: "Groceries",
    description: "Everyday essentials",
    icon: ShoppingBasket,
    color: "bg-emerald-50 text-emerald-700",
  },
];

const benefits = [
  {
    title: "Quality Products",
    description: "Shop from a carefully managed product catalog.",
    icon: ShieldCheck,
  },
  {
    title: "Easy Ordering",
    description: "Place and manage your orders in just a few clicks.",
    icon: ShoppingBag,
  },
  {
    title: "Order Updates",
    description: "Stay informed about your order status.",
    icon: Truck,
  },
  {
    title: "Customer Support",
    description: "Get help whenever you need assistance.",
    icon: Headphones,
  },
];

export default function ClientHomePage() {
  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative bg-[#101D35]">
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
              Explore our product collection, find what you need, and enjoy a
              simple and convenient way to shop.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/client/products"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D9A441] px-6 py-3.5 text-sm font-bold text-[#101D35] shadow-lg shadow-black/10 transition hover:-translate-y-1 hover:bg-[#e7b953]"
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
                Easy Shopping
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#D9A441]" />
                Simple Ordering
              </span>
            </div>
          </div>

          {/* Hero visual */}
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
                      Make life comfortable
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

      {/* Benefits */}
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

      {/* Categories */}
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
              Find products that match your everyday needs.
            </p>
          </div>

          <Link
            href="/client/products"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#101D35] transition hover:text-[#D9A441]"
          >
            View All Products <ArrowRight size={17} />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <Link
                href="/client/products"
                key={category.name}
                className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#D9A441]/60 hover:shadow-xl"
              >
                <div
                  className={`flex h-16 w-16 items-center justify-center rounded-2xl ${category.color} transition group-hover:scale-105`}
                >
                  <Icon size={31} />
                </div>

                <h3 className="mt-6 text-xl font-bold text-[#101D35]">
                  {category.name}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  {category.description}
                </p>

                <div className="mt-6 flex items-center gap-2 text-sm font-bold text-[#101D35] group-hover:text-[#D9A441]">
                  Explore Category
                  <ArrowRight size={17} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-20">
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
              Browse our available products and place your order with ease.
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
    </div>
  );
}