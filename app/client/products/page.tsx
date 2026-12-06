"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShoppingCart,
  Package,
  SlidersHorizontal,
  ArrowRight,
  X,
  CheckCircle2,
  AlertCircle,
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

type CartItem = {
  productId: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);

export default function ClientProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("default");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/products");
        const data: unknown = await response.json();

        if (!response.ok) {
          throw new Error("Unable to load products.");
        }

        const result = Array.isArray(data)
          ? data
          : typeof data === "object" &&
              data !== null &&
              "products" in data &&
              Array.isArray(data.products)
            ? data.products
            : [];

        setProducts(result as Product[]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const categories = useMemo(() => {
    const names = products
      .map(
        (product) =>
          product.category?.name ||
          product.categoryName ||
          "Uncategorized"
      )
      .filter(Boolean);

    return ["All", ...Array.from(new Set(names))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const category =
        product.category?.name ||
        product.categoryName ||
        "Uncategorized";

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        (product.sku || "").toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" || category === selectedCategory;

      return (
        product.isActive === true &&
        matchesSearch &&
        matchesCategory
      );
    });

    if (sortBy === "price-low") {
      result = [...result].sort(
        (a, b) => a.sellingPrice - b.sellingPrice
      );
    } else if (sortBy === "price-high") {
      result = [...result].sort(
        (a, b) => b.sellingPrice - a.sellingPrice
      );
    } else if (sortBy === "name") {
      result = [...result].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    return result;
  }, [products, search, selectedCategory, sortBy]);


const addToCart = (product: Product) => {
  const productId = product.id || product._id;

  if (!productId) {
    setMessage("Product ID is missing.");
    return;
  }

  if (product.quantity <= 0) {
    setMessage("This product is currently out of stock.");
    return;
  }

  try {
    const savedCart = localStorage.getItem("client_cart");
    const parsed: unknown = savedCart ? JSON.parse(savedCart) : [];

    const existingCart: CartItem[] = Array.isArray(parsed)
      ? parsed
      : [];

    const existingItem = existingCart.find(
      (item) => item.productId === productId
    );

    if (existingItem) {
      if (existingItem.quantity >= product.quantity) {
        setMessage("You cannot add more than the available stock.");
        return;
      }

      existingItem.quantity += 1;
    } else {
      existingCart.push({
        productId,
        name: product.name,
        price: product.sellingPrice,
        image: product.image,
        quantity: 1,
      });
    }

    localStorage.setItem("client_cart", JSON.stringify(existingCart));

    // Immediately update the Navbar cart count.
    window.dispatchEvent(new Event("cart-updated"));

    setMessage(`${product.name} added to your cart.`);
  } catch (error) {
    console.error("ADD TO CART ERROR:", error);
    setMessage("Unable to update your cart.");
  }
};

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Page heading */}
      <section className="bg-[#101D35] px-6 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[2px] text-[#D9A441]">
            Our Collection
          </p>

          <div className="mt-3 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
                Explore Products
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">
                Discover our available products and find exactly what
                you need.
              </p>
            </div>

            <Link
              href="/client/cart"
              className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-3 text-sm font-bold text-[#101D35] transition hover:bg-[#e7b953]"
            >
              <ShoppingCart size={18} />
              View Cart
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Search and filters */}
        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by product name or SKU..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-[#101D35] outline-none transition placeholder:text-slate-400 focus:border-[#D9A441] focus:bg-white focus:ring-2 focus:ring-[#D9A441]/15"
              />
            </div>

            <div className="relative">
              <SlidersHorizontal
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-[#101D35] outline-none focus:border-[#D9A441]"
              >
                <option value="default">Default sorting</option>
                <option value="name">Name: A to Z</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Category filters */}
          <div className="mt-5 flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  selectedCategory === category
                    ? "bg-[#101D35] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Feedback message */}
        {message && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} />
              {message}
            </span>
            <button
              onClick={() => setMessage("")}
              aria-label="Close message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Products heading */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#101D35]">
              Available Products
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? "Loading products..."
                : `${filteredProducts.length} products found`}
            </p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="h-52 bg-slate-200" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-2/3 rounded bg-slate-200" />
                  <div className="h-4 w-1/2 rounded bg-slate-200" />
                  <div className="h-10 rounded-lg bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
            <AlertCircle className="mx-auto text-red-500" size={35} />
            <h3 className="mt-3 font-bold text-red-800">
              Could not load products
            </h3>
            <p className="mt-2 text-sm text-red-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#101D35] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Product cards */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const stockAvailable = product.quantity > 0;
              const category =
                product.category?.name ||
                product.categoryName ||
                "Uncategorized";

              return (
                <article
                  key={product.id || product._id}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-[#D9A441]/50 hover:shadow-xl"
                >
                  <div className="relative flex h-52 items-center justify-center overflow-hidden bg-slate-100">
                    {product.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                        <Package
                          size={65}
                          strokeWidth={1.2}
                          className="text-slate-400"
                        />
                      </div>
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
                      {product.description || "Quality product available to order."}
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

                    <button
                      onClick={() => addToCart(product)}
                      disabled={!stockAvailable}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#101D35] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1b3155] disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      <ShoppingCart size={17} />
                      {stockAvailable ? "Add to Cart" : "Out of Stock"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Package size={32} />
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#101D35]">
              No Products Found
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              We could not find products matching your search. Try another
              keyword or category.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setSelectedCategory("All");
              }}
              className="mt-5 rounded-xl bg-[#101D35] px-5 py-3 text-sm font-bold text-white hover:bg-[#1b3155]"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}