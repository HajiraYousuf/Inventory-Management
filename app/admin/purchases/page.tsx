
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ShoppingCart,
  Plus,
  Search,
  Eye,
  Pencil,
  X,
  RefreshCw,
  Package,
  Truck,
  CalendarDays,
  AlertCircle,
  CheckCircle2,
  Trash2,
  ChevronDown,
  Receipt,
} from "lucide-react";

interface Supplier {
  _id?: string;
  id?: string;
  companyName?: string;
  address?: string;
  user?: {
    fullName: string;
    email: string;
    isActive?: boolean;
  };
}

interface Product {
  _id?: string;
  id?: string;
  name: string;
  sku: string;
  purchasePrice: number;
  quantity: number;
  unit: string;
  isActive: boolean;
}

interface Purchase {
  _id?: string;
  id: string;
  purchaseNo: string;
  supplierId: string;
  supplierName?: string;
  createdById: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  notes?: string;
  purchaseDate: string;
  createdAt: string;
}

interface PurchaseItem {
  id?: string;
  productId: string;
  productName?: string;
  productSku?: string;
  quantity: number;
  unitCost: number;
  subtotal: number;
}

interface PurchaseDetails {
  purchase: Purchase;
  items: PurchaseItem[];
  payments: Array<Record<string, unknown>>;
  supplier: Supplier | null;
}

interface FormItem {
  productId: string;
  quantity: string;
  unitCost: string;
}

const emptyItem: FormItem = {
  productId: "",
  quantity: "1",
  unitCost: "0",
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(amount) || 0);

const formatDate = (date?: string) =>
  date ? new Date(date).toLocaleDateString() : "—";

const getId = (item: { _id?: string; id?: string }) =>
  String(item._id || item.id || "");

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modal, setModal] = useState<"add" | "edit" | "view" | null>(null);
  const [selected, setSelected] = useState<Purchase | null>(null);
  const [details, setDetails] = useState<PurchaseDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [supplierId, setSupplierId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<FormItem[]>([{ ...emptyItem }]);

  const [editStatus, setEditStatus] = useState("RECEIVED");
  const [editPaymentStatus, setEditPaymentStatus] = useState("UNPAID");
  const [editNotes, setEditNotes] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [purchaseRes, supplierRes, productRes] = await Promise.all([
        fetch("/api/purchases", { cache: "no-store" }),
        fetch("/api/suppliers", { cache: "no-store" }),
        fetch("/api/products", { cache: "no-store" }),
      ]);

      const [purchaseData, supplierData, productData] = await Promise.all([
        purchaseRes.json(),
        supplierRes.json(),
        productRes.json(),
      ]);

      if (!purchaseRes.ok) {
        throw new Error(purchaseData.message || "Failed to load purchases");
      }

      if (!supplierRes.ok) {
        throw new Error(supplierData.message || "Failed to load suppliers");
      }

      if (!productRes.ok) {
        throw new Error(productData.message || "Failed to load products");
      }

      const purchaseList = Array.isArray(purchaseData)
        ? purchaseData
        : purchaseData.purchases || purchaseData.data || [];

      setPurchases(
        purchaseList.map((purchase: any) => ({
          ...purchase,
          id: String(purchase.id || purchase._id || ""),
          _id: String(purchase._id || purchase.id || ""),
          supplierId: String(purchase.supplierId || ""),
        }))
      );

      setSuppliers(
        (Array.isArray(supplierData)
          ? supplierData
          : supplierData.suppliers || supplierData.data || []
        ).map((supplier: Supplier) => ({
          ...supplier,
          id: getId(supplier),
        }))
      );

      setProducts(
        (Array.isArray(productData)
          ? productData
          : productData.products || productData.data || []
        ).map((product: Product) => ({
          ...product,
          id: getId(product),
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const getSupplierName = (id: string) => {
    const supplier = suppliers.find((item) => getId(item) === id);

    return (
      supplier?.companyName ||
      supplier?.user?.fullName ||
      "Unknown supplier"
    );
  };

  const filteredPurchases = useMemo(() => {
    return purchases.filter((purchase) => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        !searchValue ||
        purchase.purchaseNo?.toLowerCase().includes(searchValue) ||
        getSupplierName(purchase.supplierId)
          .toLowerCase()
          .includes(searchValue);

      const matchesStatus =
        statusFilter === "ALL" || purchase.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [purchases, suppliers, search, statusFilter]);

  const totalAmount = purchases.reduce(
    (sum, purchase) => sum + Number(purchase.totalAmount || 0),
    0
  );

  const receivedCount = purchases.filter(
    (purchase) => purchase.status === "RECEIVED"
  ).length;

  const pendingCount = purchases.filter(
    (purchase) => purchase.status === "PENDING"
  ).length;

  const calculatedTotal = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.quantity) || 0) * (Number(item.unitCost) || 0),
    0
  );

  function openAdd() {
    setSupplierId("");
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    setNotes("");
    setItems([{ ...emptyItem }]);
    setError("");
    setSuccess("");
    setModal("add");
  }

  function openEdit(purchase: Purchase) {
    setSelected(purchase);
    setEditStatus(purchase.status || "RECEIVED");
    setEditPaymentStatus(purchase.paymentStatus || "UNPAID");
    setEditNotes(purchase.notes || "");
    setError("");
    setModal("edit");
  }

  async function openView(purchase: Purchase) {
    const purchaseId = purchase.id || purchase._id;

    if (!purchaseId) {
      setError("Purchase ID is missing");
      return;
    }

    setSelected(purchase);
    setDetails(null);
    setDetailsLoading(true);
    setError("");
    setModal("view");

    try {
      const response = await fetch(`/api/purchases/${purchaseId}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load purchase details");
      }

      setDetails(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load details");
    } finally {
      setDetailsLoading(false);
    }
  }

  function closeModal() {
    if (saving) return;

    setModal(null);
    setSelected(null);
    setDetails(null);
    setError("");
  }

  function updateItem(index: number, field: keyof FormItem, value: string) {
    setItems((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function selectProduct(index: number, productId: string) {
    const product = products.find((item) => getId(item) === productId);

    setItems((current) =>
      current.map((item, i) =>
        i === index
          ? {
              ...item,
              productId,
              unitCost: product
                ? String(product.purchasePrice || 0)
                : "0",
            }
          : item
      )
    );
  }

  function addItem() {
    setItems((current) => [...current, { ...emptyItem }]);
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, i) => i !== index));
  }

  async function createPurchase(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!supplierId) {
      setError("Please select a supplier");
      return;
    }

    if (items.length === 0 || items.some((item) => !item.productId)) {
      setError("Please select a product for every purchase item");
      return;
    }

    const productIds = items.map((item) => item.productId);

    if (new Set(productIds).size !== productIds.length) {
      setError(
        "A product can only appear once. Increase its quantity instead."
      );
      return;
    }

    const invalidItem = items.some(
      (item) =>
        !Number.isSafeInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0 ||
        !Number.isFinite(Number(item.unitCost)) ||
        Number(item.unitCost) < 0
    );

    if (invalidItem) {
      setError("Please enter valid quantities and unit costs");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId,
          purchaseDate,
          notes,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: Number(item.quantity),
            unitCost: Number(item.unitCost),
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to create purchase");
      }

      setModal(null);
      setSuccess(
        `${data.message || "Purchase created successfully"} ${
          data.purchase?.purchaseNo || ""
        }`
      );

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function updatePurchase(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const purchaseId = selected?.id || selected?._id;

    if (!purchaseId) {
      setError("Purchase ID is missing. Please refresh and try again.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`/api/purchases/${purchaseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          paymentStatus: editPaymentStatus,
          notes: editNotes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update purchase");
      }

      setModal(null);
      setSelected(null);
      setSuccess(data.message || "Purchase updated successfully");

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <ShoppingCart size={16} />
            <span>Management</span>
            <span>/</span>
            <span className="font-medium text-blue-600">Purchases</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#101D3A]">
            Purchases
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage supplier purchases and incoming stock.
          </p>
        </div>

        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
        >
          <Plus size={18} />
          New Purchase
        </button>
      </div>

      {/* Alerts */}
      {success && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {success}
          </div>
          <button type="button" onClick={() => setSuccess("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {error && !modal && (
        <ErrorMessage message={error} onClose={() => setError("")} />
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Purchases"
          value={purchases.length.toString()}
          description="All recorded purchases"
          icon={<ShoppingCart size={21} />}
          color="blue"
        />
        <StatCard
          title="Total Purchase Value"
          value={money(totalAmount)}
          description="Combined purchase amount"
          icon={<Receipt size={21} />}
          color="purple"
        />
        <StatCard
          title="Received"
          value={receivedCount.toString()}
          description="Purchases received"
          icon={<Package size={21} />}
          color="green"
        />
        <StatCard
          title="Pending"
          value={pendingCount.toString()}
          description="Awaiting processing"
          icon={<Truck size={21} />}
          color="orange"
        />
      </div>

      {/* Purchase table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-bold text-[#101D3A]">Purchase History</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredPurchases.length} purchase(s) found
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search purchase or supplier..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 sm:w-64"
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-9 text-sm text-slate-600 outline-none focus:border-blue-500 sm:w-40"
              >
                <option value="ALL">All Status</option>
                <option value="RECEIVED">Received</option>
                <option value="PENDING">Pending</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-4">Purchase No.</th>
                <th className="px-6 py-4">Supplier</th>
                <th className="px-6 py-4">Purchase Date</th>
                <th className="px-6 py-4">Total Amount</th>
                <th className="px-6 py-4">Payment</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr key="loading-purchases">
                  <td colSpan={7} className="py-16 text-center text-slate-500">
                    <RefreshCw
                      className="mx-auto mb-3 animate-spin"
                      size={25}
                    />
                    Loading purchases...
                  </td>
                </tr>
              ) : filteredPurchases.length === 0 ? (
                <tr key="empty-purchases">
                  <td colSpan={7} className="py-16 text-center">
                    <ShoppingCart
                      className="mx-auto mb-3 text-slate-300"
                      size={36}
                    />
                    <p className="font-semibold text-slate-700">
                      No purchases found
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      Create a purchase to see it here.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredPurchases.map((purchase) => (
                  <tr
                    key={purchase.id}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="px-6 py-4">
                      <p className="font-bold text-[#101D3A]">
                        {purchase.purchaseNo}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Purchase record
                      </p>
                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-slate-700">
                      {purchase.supplierName ||
                        getSupplierName(purchase.supplierId)}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-500">
                      {formatDate(purchase.purchaseDate)}
                    </td>

                    <td className="px-6 py-4 text-sm font-bold text-[#101D3A]">
                      {money(purchase.totalAmount)}
                    </td>

                    <td className="px-6 py-4">
                      <PaymentBadge status={purchase.paymentStatus} />
                    </td>

                    <td className="px-6 py-4">
                      <PurchaseStatus status={purchase.status} />
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <ActionButton
                          title="View purchase"
                          onClick={() => openView(purchase)}
                        >
                          <Eye size={17} />
                        </ActionButton>
                        <ActionButton
                          title="Edit purchase"
                          onClick={() => openEdit(purchase)}
                        >
                          <Pencil size={16} />
                        </ActionButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create purchase modal */}
      {modal === "add" && (
        <ModalShell title="Create New Purchase" onClose={closeModal}>
          <form onSubmit={createPurchase} className="space-y-5 p-6">
            {error && <ErrorMessage message={error} />}

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Supplier *</label>
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select supplier</option>
                  {suppliers
                    .filter((supplier) => supplier.user?.isActive !== false)
                    .map((supplier) => (
                      <option key={getId(supplier)} value={getId(supplier)}>
                        {supplier.companyName ||
                          supplier.user?.fullName ||
                          "Supplier"}
                      </option>
                    ))}
                </select>

                {suppliers.length === 0 && (
                  <p className="mt-1 text-xs text-red-500">
                    No suppliers found. Add a supplier first.
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass}>Purchase Date *</label>
                <input
                  required
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
                <div>
                  <h3 className="font-bold text-[#101D3A]">Purchase Items</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Add products received from the supplier.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                >
                  <Plus size={15} />
                  Add Item
                </button>
              </div>

              <div className="space-y-4 p-4">
                {items.map((item, index) => {
                  const product = products.find(
                    (p) => getId(p) === item.productId
                  );

                  return (
                    <div
                      key={`purchase-item-${index}`}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-700">
                          Item {index + 1}
                        </p>

                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Remove item"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="sm:col-span-3">
                          <label className={labelClass}>Product *</label>
                          <select
                            required
                            value={item.productId}
                            onChange={(e) =>
                              selectProduct(index, e.target.value)
                            }
                            className={inputClass}
                          >
                            <option value="">Select product</option>
                            {products
                              .filter((p) => p.isActive !== false)
                              .map((p) => (
                                <option key={getId(p)} value={getId(p)}>
                                  {p.name} ({p.sku})
                                </option>
                              ))}
                          </select>

                          {product && (
                            <p className="mt-1.5 text-xs text-slate-400">
                              Current stock: {product.quantity}{" "}
                              {product.unit || "units"}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className={labelClass}>Quantity *</label>
                          <input
                            required
                            type="number"
                            min="1"
                            step="1"
                            value={item.quantity}
                            onChange={(e) =>
                              updateItem(index, "quantity", e.target.value)
                            }
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Unit Cost *</label>
                          <input
                            required
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitCost}
                            onChange={(e) =>
                              updateItem(index, "unitCost", e.target.value)
                            }
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Subtotal</label>
                          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-[#101D3A]">
                            {money(
                              Number(item.quantity) * Number(item.unitCost)
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {products.length === 0 && (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                    No active products available. Create a product first.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 bg-blue-50/60 px-5 py-4">
                <span className="text-sm font-semibold text-slate-600">
                  Purchase Total
                </span>
                <span className="text-xl font-bold text-[#101D3A]">
                  {money(calculatedTotal)}
                </span>
              </div>
            </div>

            <div>
              <label className={labelClass}>Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional purchase notes..."
                className={inputClass}
              />
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-800">
              <strong>Stock update:</strong> Creating this purchase
              automatically increases product stock and records stock
              movements. New purchases start with payment status UNPAID.
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving || !suppliers.length || !products.length}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving && <RefreshCw size={16} className="animate-spin" />}
                {saving ? "Creating..." : "Create Purchase"}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Edit purchase modal */}
      {modal === "edit" && selected && (
        <ModalShell title={`Edit ${selected.purchaseNo}`} onClose={closeModal}>
          <form onSubmit={updatePurchase} className="space-y-5 p-6">
            {error && <ErrorMessage message={error} />}

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-400">Purchase Amount</p>
              <p className="mt-1 text-2xl font-bold text-[#101D3A]">
                {money(selected.totalAmount)}
              </p>
            </div>

            <div>
              <label className={labelClass}>Purchase Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className={inputClass}
              >
                <option value="PENDING">Pending</option>
                <option value="RECEIVED">Received</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Payment Status</label>
              <select
                value={editPaymentStatus}
                onChange={(e) => setEditPaymentStatus(e.target.value)}
                className={inputClass}
              >
                <option value="UNPAID">Unpaid</option>
                <option value="PARTIAL">Partial</option>
                <option value="PAID">Paid</option>
              </select>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                This updates the purchase payment status. It does not create a
                payment transaction or change stock quantities.
              </p>
            </div>

            <div>
              <label className={labelClass}>Notes</label>
              <textarea
                rows={4}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Purchase notes..."
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving && <RefreshCw size={16} className="animate-spin" />}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Purchase details */}
      {modal === "view" && selected && (
        <ModalShell title="Purchase Details" onClose={closeModal}>
          {detailsLoading ? (
            <div className="py-16 text-center text-slate-500">
              <RefreshCw
                size={25}
                className="mx-auto mb-3 animate-spin"
              />
              Loading purchase details...
            </div>
          ) : details ? (
            <div className="space-y-5 p-6">
              {error && <ErrorMessage message={error} />}

              <div className="flex flex-col justify-between gap-3 rounded-xl bg-[#101D3A] p-5 text-white sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs text-slate-300">Purchase Number</p>
                  <h3 className="mt-1 text-xl font-bold">
                    {details.purchase.purchaseNo}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    {formatDate(details.purchase.purchaseDate)}
                  </p>
                </div>

                <div className="space-y-2">
                  <PurchaseStatus status={details.purchase.status} />
                  <PaymentBadge status={details.purchase.paymentStatus} />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoBox
                  icon={<Truck size={18} />}
                  label="Supplier"
                  value={
                    details.supplier?.companyName ||
                    details.supplier?.user?.fullName ||
                    getSupplierName(details.purchase.supplierId)
                  }
                />
                <InfoBox
                  icon={<CalendarDays size={18} />}
                  label="Purchase Date"
                  value={formatDate(details.purchase.purchaseDate)}
                />
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                  <h3 className="text-sm font-bold text-[#101D3A]">
                    Purchased Items
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px] text-left">
                    <thead>
                      <tr className="text-xs text-slate-500">
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Qty</th>
                        <th className="px-4 py-3">Unit Cost</th>
                        <th className="px-4 py-3 text-right">Subtotal</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {details.items.map((item, index) => {
                        const product = products.find(
                          (p) => getId(p) === item.productId
                        );

                        return (
                          <tr
                            key={item.id || `${item.productId}-${index}`}
                            className="text-sm"
                          >
                            <td className="px-4 py-3 font-medium text-slate-700">
                              {item.productName || product?.name || "Product"}
                              {(item.productSku || product?.sku) && (
                                <span className="mt-1 block text-xs text-slate-400">
                                  {item.productSku || product?.sku}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {item.quantity}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {money(item.unitCost)}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-800">
                              {money(item.subtotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-4">
                  <span className="font-semibold text-slate-600">
                    Total Amount
                  </span>
                  <span className="text-lg font-bold text-[#101D3A]">
                    {money(details.purchase.totalAmount)}
                  </span>
                </div>
              </div>

              {details.purchase.notes && (
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="mb-1 text-xs font-semibold text-slate-400">
                    Notes
                  </p>
                  <p className="text-sm text-slate-700">
                    {details.purchase.notes}
                  </p>
                </div>
              )}

              <div className="flex justify-end border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl bg-[#101D3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D315A]"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6">
              <ErrorMessage message={error || "Unable to load details"} />
            </div>
          )}
        </ModalShell>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ReactNode;
  color: "blue" | "purple" | "green" | "orange";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-violet-50 text-violet-600",
    green: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles[color]}`}
        >
          {icon}
        </div>
        <span className="text-xs font-medium text-slate-400">Overview</span>
      </div>

      <p className="mt-5 text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-1 break-words text-2xl font-bold tracking-tight text-[#101D3A]">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function PurchaseStatus({ status }: { status: string }) {
  const styles: Record<string, string> = {
    RECEIVED: "bg-emerald-50 text-emerald-700",
    PENDING: "bg-amber-50 text-amber-700",
    CANCELLED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function PaymentBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PAID: "bg-emerald-50 text-emerald-700",
    PARTIAL: "bg-amber-50 text-amber-700",
    UNPAID: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "UNPAID"}
    </span>
  );
}

function ActionButton({
  children,
  title,
  onClick,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
    >
      {children}
    </button>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101D3A]/50 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5">
          <h2 className="text-lg font-bold text-[#101D3A]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ErrorMessage({
  message,
  onClose,
}: {
  message: string;
  onClose?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
      <div className="flex items-center gap-2">
        <AlertCircle size={17} className="shrink-0" />
        {message}
      </div>
      {onClose && (
        <button type="button" onClick={onClose}>
          <X size={16} />
        </button>
      )}
    </div>
  );
}

function InfoBox({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-700">
          {value}
        </p>
      </div>
    </div>
  );
}
