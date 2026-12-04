
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  Edit,
  RefreshCw,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Package,
  X,
  Loader2,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

type Product = {
  id: string;
  name: string;
  sku?: string;
  sellingPrice: number;
  quantity: number;
  isActive: boolean;
};

type Client = {
  id: string;
  _id?: string;
  userId: string;
  address?: string | null;
  createdAt: string;
  user: {
    fullName: string;
    email: string;
    phone?: string | null;
    isActive: boolean;
  };
};

type SaleItem = {
  id?: string;
  productId: string;
  productName?: string;
  productSku?: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

type Sale = {
  id: string;
  saleNo: string;
  clientId?: string | null;
  clientName?: string;
  saleType: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  notes?: string | null;
  saleDate: string;
  items?: SaleItem[];
  itemCount?: number;
};

type SaleDetails = {
  sale: Sale;
  items: SaleItem[];
  payments: {
    id: string;
    amount: number;
    method?: string;
    status?: string;
    paymentDate?: string;
  }[];
  client: {
    user?: {
      fullName?: string;
      email?: string;
    };
    companyName?: string;
  } | null;
};

type SaleFormItem = {
  productId: string;
  quantity: number;
};

const currency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value || 0));

const dateFormat = (value: string) =>
  value
    ? new Date(value).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "-";

function StatusBadge({ value }: { value: string }) {
  const styles: Record<string, string> = {
    COMPLETED: "bg-green-100 text-green-700",
    PAID: "bg-green-100 text-green-700",
    PENDING: "bg-amber-100 text-amber-700",
    PARTIAL: "bg-amber-100 text-amber-700",
    UNPAID: "bg-red-100 text-red-700",
    CANCELLED: "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[value] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {value}
    </span>
  );
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");

  const [showCreate, setShowCreate] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [details, setDetails] = useState<SaleDetails | null>(null);

  const [clientId, setClientId] = useState("");
  const [notes, setNotes] = useState("");
  const [formItems, setFormItems] = useState<SaleFormItem[]>([
    { productId: "", quantity: 1 },
  ]);

  const [editStatus, setEditStatus] = useState("COMPLETED");
  const [editPaymentStatus, setEditPaymentStatus] = useState("UNPAID");
  const [editNotes, setEditNotes] = useState("");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [salesRes, productsRes, clientsRes] = await Promise.all([
        fetch("/api/sales", { cache: "no-store" }),
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/clients", { cache: "no-store" }),
      ]);

      const [salesData, productsData, clientsData] = await Promise.all([
        salesRes.json(),
        productsRes.json(),
        clientsRes.json(),
      ]);

      if (!salesRes.ok) {
        throw new Error(salesData.message || "Failed to load sales");
      }

      if (!productsRes.ok) {
        throw new Error(productsData.message || "Failed to load products");
      }

      if (!clientsRes.ok) {
        throw new Error(clientsData.message || "Failed to load clients");
      }

      const salesList = Array.isArray(salesData)
        ? salesData
        : salesData.sales ?? [];

      const productsList = Array.isArray(productsData)
        ? productsData
        : productsData.products ?? [];

      const clientsList = Array.isArray(clientsData)
        ? clientsData
        : clientsData.clients ?? [];

      setSales(salesList);
      setProducts(
        productsList.map((product: Product & { _id?: string }) => ({
          ...product,
          id: product.id ?? product._id ?? "",
        }))
      );
      setClients(
        clientsList.map((client: Client & { _id?: string }) => ({
          ...client,
          id: client.id ?? client._id ?? "",
        }))
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      const matchesSearch =
        sale.saleNo?.toLowerCase().includes(search.toLowerCase()) ||
        sale.clientName?.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || sale.status === statusFilter;

      const matchesPayment =
        paymentFilter === "ALL" ||
        sale.paymentStatus === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [sales, search, statusFilter, paymentFilter]);

  const totalSales = sales.length;

  const totalRevenue = sales
    .filter((sale) => sale.status !== "CANCELLED")
    .reduce((sum, sale) => sum + Number(sale.totalAmount || 0), 0);

  const completedSales = sales.filter(
    (sale) => sale.status === "COMPLETED"
  ).length;

  const unpaidSales = sales.filter(
    (sale) =>
      sale.paymentStatus === "UNPAID" ||
      sale.paymentStatus === "PARTIAL"
  ).length;

  const formTotal = formItems.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    return (
      sum +
      (product ? product.sellingPrice * Number(item.quantity || 0) : 0)
    );
  }, 0);

  function resetCreateForm() {
    setClientId("");
    setNotes("");
    setFormItems([{ productId: "", quantity: 1 }]);
  }

  function addItem() {
    setFormItems((previous) => [
      ...previous,
      { productId: "", quantity: 1 },
    ]);
  }

  function removeItem(index: number) {
    setFormItems((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  function updateItem(
    index: number,
    field: keyof SaleFormItem,
    value: string | number
  ) {
    setFormItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );
  }

  async function createSale(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const validItems = formItems.filter(
        (item) => item.productId && Number(item.quantity) > 0
      );

      if (validItems.length === 0) {
        throw new Error("Add at least one valid product");
      }

      const productIds = validItems.map((item) => item.productId);

      if (new Set(productIds).size !== productIds.length) {
        throw new Error("Each product should appear only once");
      }

      for (const item of validItems) {
        const product = products.find(
          (p) => p.id === item.productId
        );

        if (!product) {
          throw new Error("Please select a valid product");
        }

        if (
          !Number.isSafeInteger(Number(item.quantity)) ||
          Number(item.quantity) <= 0
        ) {
          throw new Error("Quantity must be a positive whole number");
        }

        if (Number(item.quantity) > product.quantity) {
          throw new Error(
            `Not enough stock for ${product.name}. Available: ${product.quantity}`
          );
        }
      }

      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: clientId || undefined,
          notes,
          items: validItems.map((item) => ({
            productId: item.productId,
            quantity: Number(item.quantity),
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create sale");
      }

      setSuccess(`Sale ${data.saleNo} created successfully`);
      setShowCreate(false);
      resetCreateForm();
      await fetchData();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to create sale"
      );
    } finally {
      setSaving(false);
    }
  }

  async function openDetails(sale: Sale) {
    try {
      setError("");
      setSelectedSale(sale);
      setShowDetails(true);
      setDetails(null);

      const response = await fetch(`/api/sales/${sale.id}`, {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load sale details");
      }

      setDetails(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load details"
      );
      setShowDetails(false);
    }
  }

  function openEdit(sale: Sale) {
    setSelectedSale(sale);
    setEditStatus(sale.status);
    setEditPaymentStatus(sale.paymentStatus);
    setEditNotes(sale.notes ?? "");
    setShowEdit(true);
  }

  async function updateSale(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedSale) return;

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        `/api/sales/${selectedSale.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: editStatus,
            paymentStatus: editPaymentStatus,
            notes: editNotes,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update sale");
      }

      setSuccess("Sale updated successfully");
      setShowEdit(false);
      await fetchData();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to update sale"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage sales, orders, stock and payments
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => void fetchData()}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => {
              setError("");
              setSuccess("");
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#741F35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5f192b]"
          >
            <Plus size={18} />
            New Sale
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle size={18} />
          <span>{success}</span>
          <button
            onClick={() => setSuccess("")}
            className="ml-auto"
            aria-label="Dismiss success"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Sales"
          value={String(totalSales)}
          icon={<ShoppingCart size={21} />}
          color="burgundy"
        />
        <StatCard
          title="Total Revenue"
          value={currency(totalRevenue)}
          icon={<DollarSign size={21} />}
          color="green"
        />
        <StatCard
          title="Completed Sales"
          value={String(completedSales)}
          icon={<TrendingUp size={21} />}
          color="blue"
        />
        <StatCard
          title="Unpaid / Partial"
          value={String(unpaidSales)}
          icon={<Package size={21} />}
          color="orange"
        />
      </div>

      {/* Sales table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="font-semibold text-gray-900">Sales History</h2>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search sale or customer..."
                className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#741F35] sm:w-64"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#741F35]"
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#741F35]"
            >
              <option value="ALL">All payments</option>
              <option value="PAID">Paid</option>
              <option value="UNPAID">Unpaid</option>
              <option value="PARTIAL">Partial</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Sale No.</th>
                <th className="px-5 py-4 font-semibold">Customer</th>
                <th className="px-5 py-4 font-semibold">Date</th>
                <th className="px-5 py-4 font-semibold">Items</th>
                <th className="px-5 py-4 font-semibold">Total</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Payment</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr key="loading">
                  <td colSpan={8} className="py-12 text-center text-gray-500">
                    <Loader2 className="mx-auto mb-2 animate-spin" />
                    Loading sales...
                  </td>
                </tr>
              ) : filteredSales.length === 0 ? (
                <tr key="empty">
                  <td colSpan={8} className="py-12 text-center text-gray-500">
                    No sales found
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 font-semibold text-[#741F35]">
                      {sale.saleNo}
                    </td>
                    <td className="px-5 py-4 text-gray-700">
                      {sale.clientName || "Walk-in customer"}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {dateFormat(sale.saleDate)}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {sale.itemCount ?? sale.items?.length ?? 0}
                    </td>
                    <td className="px-5 py-4 font-semibold text-gray-900">
                      {currency(sale.totalAmount)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge value={sale.status} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge value={sale.paymentStatus} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => void openDetails(sale)}
                          title="View details"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => openEdit(sale)}
                          title="Edit sale"
                          className="rounded-lg border border-gray-200 p-2 text-[#741F35] hover:bg-[#741F35]/5"
                        >
                          <Edit size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
          Showing {filteredSales.length} of {sales.length} sales
        </div>
      </div>

      {/* CREATE SALE MODAL */}
      {showCreate && (
        <Modal
          title="Create New Sale"
          onClose={() => setShowCreate(false)}
          wide
        >
          <form onSubmit={createSale} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Customer
              </label>
              <select
  value={clientId}
  onChange={(e) => setClientId(e.target.value)}
  className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
>
  <option value="">Walk-in customer</option>

  {clients
    .filter((client) => client.user?.isActive && (client.id || client._id))
    .map((client) => {
      const clientIdValue = client.id || client._id!;

      return (
        <option key={clientIdValue} value={clientIdValue}>
          {client.user.fullName} - {client.user.email}
        </option>
      );
    })}
</select>
              <p className="mt-1 text-xs text-gray-500">
                Leave empty for a walk-in customer.
              </p>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">Sale Items</h3>
                <button
                  type="button"
                  onClick={addItem}
                  className="text-sm font-semibold text-[#741F35] hover:underline"
                >
                  + Add product
                </button>
              </div>

              <div className="space-y-3">
                {formItems.map((item, index) => {
                  const product = products.find(
                    (p) => p.id === item.productId
                  );

                  return (
                    <div
                      key={`sale-item-${index}`}
                      className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 p-3 sm:grid-cols-[1fr_110px_130px_40px] sm:items-end"
                    >
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">
                          Product
                        </label>
                        <select
                          value={item.productId}
                          onChange={(e) =>
                            updateItem(index, "productId", e.target.value)
                          }
                          required
                          className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
                        >
                          <option value="">Select product</option>
                          {products
                            .filter(
                              (p) =>
                                p.isActive &&
                                (!formItems.some(
                                  (other, otherIndex) =>
                                    otherIndex !== index &&
                                    other.productId === p.id
                                ) || p.id === item.productId)
                            )
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.sku || "No SKU"}) — Stock: {p.quantity}
                              </option>
                            ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">
                          Quantity
                        </label>
                        <input
                          type="number"
                          min="1"
                          max={product?.quantity ?? undefined}
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(
                              index,
                              "quantity",
                              Number(e.target.value)
                            )
                          }
                          required
                          className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-600">
                          Subtotal
                        </label>
                        <div className="rounded-lg bg-gray-50 px-3 py-2.5 text-sm font-semibold text-gray-800">
                          {currency(
                            (product?.sellingPrice ?? 0) *
                              Number(item.quantity || 0)
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={formItems.length === 1}
                        onClick={() => removeItem(index)}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 disabled:opacity-30"
                        aria-label="Remove product"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Optional sale notes..."
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg bg-[#741F35]/5 p-4">
              <span className="font-semibold text-gray-700">
                Total Amount
              </span>
              <span className="text-xl font-bold text-[#741F35]">
                {currency(formTotal)}
              </span>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#741F35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5f192b] disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                Create Sale
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* VIEW SALE DETAILS */}
      {showDetails && (
        <Modal
          title="Sale Details"
          onClose={() => setShowDetails(false)}
          wide
        >
          {!details ? (
            <div className="py-12 text-center text-gray-500">
              <Loader2 className="mx-auto mb-2 animate-spin" />
              Loading details...
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InfoBox label="Sale Number" value={details.sale.saleNo} />
                <InfoBox
                  label="Customer"
                  value={
                    details.client?.companyName ||
                    details.client?.user?.fullName ||
                    "Walk-in customer"
                  }
                />
                <InfoBox
                  label="Sale Date"
                  value={dateFormat(details.sale.saleDate)}
                />
                <InfoBox
                  label="Sale Type"
                  value={details.sale.saleType}
                />
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Sale Status</p>
                  <div className="mt-2">
                    <StatusBadge value={details.sale.status} />
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Payment Status</p>
                  <div className="mt-2">
                    <StatusBadge value={details.sale.paymentStatus} />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-semibold text-gray-800">
                  Products
                </h3>
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="w-full min-w-[500px] text-sm">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        <th className="px-4 py-3 text-left">Product</th>
                        <th className="px-4 py-3 text-right">Qty</th>
                        <th className="px-4 py-3 text-right">Unit Price</th>
                        <th className="px-4 py-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {details.items.map((item, index) => (
                        <tr key={item.id ?? `${item.productId}-${index}`}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-800">
                              {item.productName}
                            </p>
                            <p className="text-xs text-gray-500">
                              {item.productSku}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {item.quantity}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {currency(item.unitPrice)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {currency(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-between rounded-lg bg-[#741F35]/5 p-4">
                <span className="font-semibold text-gray-700">
                  Total Amount
                </span>
                <span className="text-lg font-bold text-[#741F35]">
                  {currency(details.sale.totalAmount)}
                </span>
              </div>

              {details.sale.notes && (
                <div>
                  <p className="text-xs font-medium text-gray-500">Notes</p>
                  <p className="mt-1 text-sm text-gray-700">
                    {details.sale.notes}
                  </p>
                </div>
              )}

              <div>
                <h3 className="mb-2 font-semibold text-gray-800">
                  Payment Records
                </h3>
                {details.payments.length === 0 ? (
                  <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                    No payment records found.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {details.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex justify-between rounded-lg border border-gray-100 p-3 text-sm"
                      >
                        <span>
                          {payment.method || "Payment"} ·{" "}
                          {payment.status || "Recorded"}
                        </span>
                        <strong>{currency(payment.amount)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* EDIT SALE */}
      {showEdit && selectedSale && (
        <Modal
          title={`Edit ${selectedSale.saleNo}`}
          onClose={() => setShowEdit(false)}
        >
          <form onSubmit={updateSale} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Sale Status
              </label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
              >
                <option value="PENDING">Pending</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Payment Status
              </label>
              <select
                value={editPaymentStatus}
                onChange={(e) => setEditPaymentStatus(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
              >
                <option value="UNPAID">Unpaid</option>
                <option value="PARTIAL">Partial</option>
                <option value="PAID">Paid</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Notes
              </label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setShowEdit(false)}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#741F35] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                Save Changes
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  const colors: Record<string, string> = {
    burgundy: "bg-[#741F35]/10 text-[#741F35]",
    green: "bg-green-100 text-green-700",
    blue: "bg-blue-100 text-blue-700",
    orange: "bg-orange-100 text-orange-700",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <div className={`rounded-lg p-2.5 ${colors[color]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3 sm:p-6">
      <div
        className={`my-auto w-full ${
          wide ? "max-w-3xl" : "max-w-lg"
        } rounded-xl bg-white shadow-xl`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            type="button"
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close modal"
          >
            <X size={19} />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-5">
          {children}
        </div>
      </div>
    </div>
  );
}

function InfoBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-gray-50 p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-gray-800">
        {value || "-"}
      </p>
    </div>
  );
}
