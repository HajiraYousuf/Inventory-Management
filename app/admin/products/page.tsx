
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  AlertTriangle,
  X,
  RefreshCw,
} from "lucide-react";

type Product = {
  _id?: string;
  id?: string;
  name: string;
  sku: string;
  description?: string;
  image?: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  minStock: number;
  unit: string;
  isActive: boolean;
  categoryId: string;
  supplierId?: string | null;
  category?: { name: string };
};

type Category = {
  _id?: string;
  id?: string;
  name: string;
};

type ProductForm = {
  name: string;
  sku: string;
  description: string;
  purchasePrice: string;
  sellingPrice: string;
  quantity: string;
  minStock: string;
  unit: string;
  categoryId: string;
  supplierId: string;
};

const emptyForm: ProductForm = {
  name: "",
  sku: "",
  description: "",
  purchasePrice: "",
  sellingPrice: "",
  quantity: "0",
  minStock: "5",
  unit: "pcs",
  categoryId: "",
  supplierId: "",
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productRes, categoryRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);

      const productData = await productRes.json();
      const categoryData = await categoryRes.json();

      if (!productRes.ok) {
        throw new Error(
          productData.message || "Failed to load products"
        );
      }

      if (!categoryRes.ok) {
        throw new Error(
          categoryData.message || "Failed to load categories"
        );
      }

      const productList =
        productData.products ?? productData.data ?? productData;

      const categoryList =
        categoryData.categories ?? categoryData.data ?? categoryData;

      setProducts(Array.isArray(productList) ? productList : []);
      setCategories(Array.isArray(categoryList) ? categoryList : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const controller = new AbortController();

  async function fetchData() {
    try {
      const [productRes, categoryRes] = await Promise.all([
        fetch("/api/products", {
          cache: "no-store",
          signal: controller.signal,
        }),
        fetch("/api/categories", {
          cache: "no-store",
          signal: controller.signal,
        }),
      ]);

      const productData = await productRes.json();
      const categoryData = await categoryRes.json();

      if (!productRes.ok) {
        throw new Error(productData.message || "Failed to load products");
      }

      const productList =
        productData.products ?? productData.data ?? productData;

      const categoryList =
        categoryData.categories ?? categoryData.data ?? categoryData;

      setProducts(Array.isArray(productList) ? productList : []);
      setCategories(Array.isArray(categoryList) ? categoryList : []);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;

      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  fetchData();

  return () => controller.abort();
}, []);

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase().trim();

    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term)
    );
  }, [products, search]);

  const lowStockCount = useMemo(
    () =>
      products.filter(
        (product) => product.quantity <= product.minStock
      ).length,
    [products]
  );

  function openAddModal() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    const id = product._id ?? product.id;

    if (!id) {
      setError("Product ID is missing");
      return;
    }

    setEditingId(id);

    setForm({
      name: product.name,
      sku: product.sku,
      description: product.description ?? "",
      purchasePrice: String(product.purchasePrice),
      sellingPrice: String(product.sellingPrice),
      quantity: String(product.quantity),
      minStock: String(product.minStock),
      unit: product.unit,
      categoryId: product.categoryId,
      supplierId: product.supplierId ?? "",
    });

    setError("");
    setModalOpen(true);
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      if (!form.categoryId) {
        throw new Error("Please select a category");
      }

      const purchasePrice = Number(form.purchasePrice);
      const sellingPrice = Number(form.sellingPrice);
      const quantity = Number(form.quantity);
      const minStock = Number(form.minStock);

      if (
        !Number.isFinite(purchasePrice) ||
        !Number.isFinite(sellingPrice) ||
        purchasePrice < 0 ||
        sellingPrice < 0
      ) {
        throw new Error("Please enter valid prices");
      }

      if (
        !Number.isInteger(quantity) ||
        quantity < 0 ||
        !Number.isInteger(minStock) ||
        minStock < 0
      ) {
        throw new Error(
          "Quantity and minimum stock must be non-negative whole numbers"
        );
      }

      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        description: form.description.trim(),
        purchasePrice,
        sellingPrice,
        quantity,
        minStock,
        unit: form.unit.trim(),
        categoryId: form.categoryId,
        supplierId: form.supplierId || null,
      };

      const url = editingId
        ? `/api/products/${editingId}`
        : "/api/products";

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            result.error ||
            "Unable to save product"
        );
      }

      setModalOpen(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save product"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!id) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to delete product"
        );
      }

      await loadData();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Delete failed"
      );
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Products
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your products and stock information.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Product
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">
                Total Products
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-800">
                {products.length}
              </p>
            </div>

            <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
              <Package size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">
                Low Stock Products
              </p>
              <p className="mt-2 text-2xl font-bold text-amber-600">
                {lowStockCount}
              </p>
            </div>

            <div className="rounded-lg bg-amber-50 p-3 text-amber-600">
              <AlertTriangle size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <h2 className="font-semibold text-slate-800">
            All Products
          </h2>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or SKU..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {error && !modalOpen && (
          <div className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <Package
              className="mx-auto text-slate-300"
              size={36}
            />
            <p className="mt-3 font-medium text-slate-700">
              No products found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Add a product or try another search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-5 py-4">SKU</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Purchase Price</th>
                  <th className="px-5 py-4">Selling Price</th>
                  <th className="px-5 py-4">Stock</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const id = product._id ?? product.id ?? "";
                  const isLowStock =
                    product.quantity <= product.minStock;

                  return (
                    <tr
                      key={id}
                      className="hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                        {product.name}
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {product.sku}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {product.category?.name ??
                          categories.find(
                            (category) =>
                              (category._id ?? category.id) ===
                              product.categoryId
                          )?.name ??
                          "—"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        ${Number(product.purchasePrice).toFixed(2)}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-700">
                        ${Number(product.sellingPrice).toFixed(2)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={
                            isLowStock
                              ? "font-semibold text-amber-600"
                              : "text-slate-700"
                          }
                        >
                          {product.quantity} {product.unit}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            isLowStock
                              ? "bg-amber-50 text-amber-700"
                              : "bg-green-50 text-green-700"
                          }`}
                        >
                          {isLowStock ? "Low Stock" : "In Stock"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                            title="Edit"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => handleDelete(id)}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                            title="Delete"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-6 w-full max-w-2xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Enter product information below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setError("");
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-4 p-5"
            >
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Product Name *
                  <input
                    required
                    className={inputClass}
                    value={form.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        name: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  SKU *
                  <input
                    required
                    className={inputClass}
                    value={form.sku}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sku: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Purchase Price *
                  <input
                    required
                    min="0"
                    step="0.01"
                    type="number"
                    className={inputClass}
                    value={form.purchasePrice}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        purchasePrice: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Selling Price *
                  <input
                    required
                    min="0"
                    step="0.01"
                    type="number"
                    className={inputClass}
                    value={form.sellingPrice}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sellingPrice: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Quantity *
                  <input
                    required
                    min="0"
                    step="1"
                    type="number"
                    className={inputClass}
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        quantity: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Minimum Stock *
                  <input
                    required
                    min="0"
                    step="1"
                    type="number"
                    className={inputClass}
                    value={form.minStock}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        minStock: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Unit *
                  <input
                    required
                    className={inputClass}
                    value={form.unit}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        unit: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Category *
                  <select
                    required
                    className={inputClass}
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        categoryId: e.target.value,
                      })
                    }
                  >
                    <option value="">Select category</option>

                    {categories.map((category) => {
                      const categoryId =
                        category._id ?? category.id ?? "";

                      return (
                        <option
                          key={categoryId}
                          value={categoryId}
                        >
                          {category.name}
                        </option>
                      );
                    })}
                  </select>
                </label>

                <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
                  Description
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={form.description}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        description: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setError("");
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Product"
                      : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
