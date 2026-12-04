
"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  CreditCard,
  Wallet,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  Receipt,
  Pencil,
  X,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react";

interface Payment {
  id: string;
  paymentNo: string;
  saleId: string | null;
  purchaseId: string | null;
  recordedById: string | null;
  amount: number;
  method: string;
  status: string;
  reference: string | null;
  notes: string | null;
  paymentDate: string;
  createdAt: string;
}

type StatusFilter =
  | "ALL"
  | "COMPLETED"
  | "PENDING"
  | "FAILED"
  | "CANCELLED";

const statusOptions = [
  "PENDING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
];

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [error, setError] = useState("");
  const [selectedPayment, setSelectedPayment] =
    useState<Payment | null>(null);
  const [saving, setSaving] = useState(false);

  const [editStatus, setEditStatus] = useState("COMPLETED");
  const [editReference, setEditReference] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const fetchPayments = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch("/api/payments", {
        cache: "no-store",
      });

      const data: Payment[] | { message?: string } =
        await response.json();

      if (!response.ok) {
        throw new Error(
          !Array.isArray(data) && data.message
            ? data.message
            : "Failed to fetch payments"
        );
      }

      setPayments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchPayments();
  }, [fetchPayments]);

  const completedPayments = payments.filter(
    (payment) => payment.status === "COMPLETED"
  );

  const pendingPayments = payments.filter(
    (payment) => payment.status === "PENDING"
  );

  const failedPayments = payments.filter(
    (payment) =>
      payment.status === "FAILED" ||
      payment.status === "CANCELLED"
  );

  const totalAmount = completedPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const query = search.toLowerCase();

      const matchesSearch =
        payment.paymentNo?.toLowerCase().includes(query) ||
        payment.method?.toLowerCase().includes(query) ||
        payment.reference?.toLowerCase().includes(query) ||
        payment.saleId?.toLowerCase().includes(query) ||
        payment.purchaseId?.toLowerCase().includes(query);

      const matchesFilter =
        filter === "ALL" || payment.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [payments, search, filter]);

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (date: string) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "bg-emerald-50 text-emerald-700";

      case "PENDING":
        return "bg-amber-50 text-amber-700";

      case "FAILED":
        return "bg-red-50 text-red-700";

      case "CANCELLED":
        return "bg-gray-100 text-gray-600";

      default:
        return "bg-blue-50 text-blue-700";
    }
  };

  const openEdit = (payment: Payment) => {
    setSelectedPayment(payment);
    setEditStatus(payment.status);
    setEditReference(payment.reference ?? "");
    setEditNotes(payment.notes ?? "");
  };

  const updatePayment = async () => {
    if (!selectedPayment) return;

    try {
      setSaving(true);
      setError("");

      const response = await fetch(
        `/api/payments/${selectedPayment.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: editStatus,
            reference: editReference,
            notes: editNotes,
          }),
        }
      );

      const data: { message?: string } = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Payment update failed");
      }

      setSelectedPayment(null);
      await fetchPayments(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update payment"
      );
    } finally {
      setSaving(false);
    }
  };

  const stats = [
    {
      title: "Total Payments",
      value: payments.length.toLocaleString(),
      description: "All recorded payments",
      icon: CreditCard,
      color: "text-blue-700",
      background: "bg-blue-50",
    },
    {
      title: "Completed",
      value: completedPayments.length.toLocaleString(),
      description: "Successfully completed",
      icon: CheckCircle2,
      color: "text-emerald-700",
      background: "bg-emerald-50",
    },
    {
      title: "Pending",
      value: pendingPayments.length.toLocaleString(),
      description: "Awaiting confirmation",
      icon: Clock,
      color: "text-amber-700",
      background: "bg-amber-50",
    },
    {
      title: "Completed Amount",
      value: formatAmount(totalAmount),
      description: "Total completed payments",
      icon: Wallet,
      color: "text-purple-700",
      background: "bg-purple-50",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-[#741F35]" />
          <p className="mt-3 text-sm text-gray-500">
            Loading payments...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Payment Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track payments, review transactions and manage payment status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchPayments(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Close error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    {stat.title}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-gray-900">
                    {stat.value}
                  </h2>
                  <p className="mt-1 text-xs text-gray-400">
                    {stat.description}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${stat.background}`}>
                  <Icon size={22} className={stat.color} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment History */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Receipt size={20} className="text-[#741F35]" />
              <h2 className="font-semibold text-gray-900">
                Payment History
              </h2>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              View and manage recorded payments
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search payments..."
                className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10 sm:w-64"
              />
            </div>

            <select
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as StatusFilter)
              }
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-[#741F35]"
            >
              <option value="ALL">All Payments</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Payment</th>
                <th className="px-5 py-4 font-semibold">Transaction</th>
                <th className="px-5 py-4 font-semibold">Amount</th>
                <th className="px-5 py-4 font-semibold">Method</th>
                <th className="px-5 py-4 font-semibold">Date</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No payments found.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {payment.paymentNo}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {payment.reference || "No reference"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      {payment.saleId ? (
                        <>
                          <p className="font-medium text-gray-800">
                            Sale
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {payment.saleId}
                          </p>
                        </>
                      ) : payment.purchaseId ? (
                        <>
                          <p className="font-medium text-gray-800">
                            Purchase
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {payment.purchaseId}
                          </p>
                        </>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>

                    <td className="px-5 py-4 font-semibold text-gray-900">
                      {formatAmount(Number(payment.amount))}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                        {payment.method}
                      </span>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-gray-500">
                      {formatDate(payment.paymentDate)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(payment.status)}`}
                      >
                        {payment.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(payment)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:border-[#741F35] hover:text-[#741F35]"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
          Showing {filteredPayments.length} of {payments.length} payments
        </div>
      </div>

      {/* Failed / Cancelled summary */}
      <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <div className="rounded-lg bg-red-50 p-2.5">
          <XCircle size={20} className="text-red-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-800">
            Failed and Cancelled Payments
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            {failedPayments.length} payments need review or have been cancelled.
          </p>
        </div>
        <span className="ml-auto text-xl font-bold text-gray-900">
          {failedPayments.length}
        </span>
      </div>

      {/* Edit Modal */}
      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Update Payment
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedPayment.paymentNo}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-xs text-gray-500">Payment Amount</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">
                  {formatAmount(Number(selectedPayment.amount))}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Payment Status
                </label>
                <select
                  value={editStatus}
                  onChange={(event) => setEditStatus(event.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Reference
                </label>
                <input
                  type="text"
                  value={editReference}
                  onChange={(event) => setEditReference(event.target.value)}
                  placeholder="Enter payment reference"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Notes
                </label>
                <textarea
                  value={editNotes}
                  onChange={(event) => setEditNotes(event.target.value)}
                  rows={3}
                  placeholder="Add payment notes..."
                  className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#741F35]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 p-5">
              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                disabled={saving}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void updatePayment()}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#741F35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5e182b] disabled:opacity-60"
              >
                {saving && (
                  <RefreshCw size={15} className="animate-spin" />
                )}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
