
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Wallet,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Loader2,
  Receipt,
  CalendarDays,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";

type Payment = {
  id?: string;
  _id?: string;
  paymentNo?: string;
  saleId?: string;
  purchaseId?: string;
  amount: number;
  paymentMethod?: string;
  method?: string;
  status?: string;
  paymentDate?: string;
  createdAt?: string;
  reference?: string;
  notes?: string;
  sale?: {
    saleNo?: string;
    totalAmount?: number;
  };
};

function getPaymentStyle(status: string) {
  switch (status.toUpperCase()) {
    case "PAID":
    case "COMPLETED":
    case "SUCCESS":
      return "bg-emerald-50 text-emerald-700";
    case "PENDING":
    case "UNPAID":
      return "bg-amber-50 text-amber-700";
    case "FAILED":
    case "CANCELLED":
    case "REJECTED":
      return "bg-red-50 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function getPaymentIcon(status: string) {
  switch (status.toUpperCase()) {
    case "PAID":
    case "COMPLETED":
    case "SUCCESS":
      return <CheckCircle size={15} />;
    case "FAILED":
    case "CANCELLED":
    case "REJECTED":
      return <XCircle size={15} />;
    default:
      return <Clock size={15} />;
  }
}

export default function ClientPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [selectedPayment, setSelectedPayment] =
    useState<Payment | null>(null);

  async function fetchPayments() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/payments", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401) {
        window.location.href =
          "/login?returnUrl=%2Fclient%2Fpayments";
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            "Unable to load your payments."
        );
      }

      const result = Array.isArray(data)
        ? data
        : data.payments || [];

      setPayments(result);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchPayments();
  }, []);

  const paidPayments = payments.filter((payment) =>
    ["PAID", "COMPLETED", "SUCCESS"].includes(
      (payment.status || "").toUpperCase()
    )
  );

  const pendingPayments = payments.filter((payment) =>
    ["PENDING", "UNPAID"].includes(
      (payment.status || "").toUpperCase()
    )
  );

  const paidAmount = paidPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const pendingAmount = pendingPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const filteredPayments =
    filter === "ALL"
      ? payments
      : payments.filter(
          (payment) =>
            payment.status?.toUpperCase() === filter
        );

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#D9A441]">
              Shopping Account
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#101D35]">
              My Payments
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              View and track your payment history.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => void fetchPayments()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#101D35] hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <Link
              href="/client/orders"
              className="inline-flex items-center gap-2 rounded-xl bg-[#101D35] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1c3155]"
            >
              My Orders
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Total Payments
                </p>
                <h2 className="mt-2 text-3xl font-bold text-[#101D35]">
                  {payments.length}
                </h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <CreditCard size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Paid Amount
                </p>
                <h2 className="mt-2 text-3xl font-bold text-emerald-700">
                  ${paidAmount.toFixed(2)}
                </h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">
                  Pending Amount
                </p>
                <h2 className="mt-2 text-3xl font-bold text-amber-700">
                  ${pendingAmount.toFixed(2)}
                </h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Clock size={23} />
              </div>
            </div>
          </div>

        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            Payment History
          </h2>

          <div className="flex flex-wrap gap-2">
            {["ALL", "PAID", "PENDING", "FAILED"].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  filter === status
                    ? "bg-[#101D35] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {status === "ALL" ? "All Payments" : status}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#101D35]" />
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <Wallet size={28} className="text-[#101D35]" />
            </div>

            <h3 className="mt-5 text-xl font-bold text-[#101D35]">
              No payment records
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Your payment history will appear here when payments are recorded.
            </p>

            <Link
              href="/client/orders"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#101D35] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1c3155]"
            >
              View My Orders
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Payment
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Order
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Date
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Method
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((payment, index) => {
                    const id = payment.id || payment._id || String(index);
                    const status = payment.status || "UNKNOWN";

                    return (
                      <tr
                        key={id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#101D35]">
                              <Receipt size={19} />
                            </div>
                            <span className="text-sm font-semibold text-[#101D35]">
                              {payment.paymentNo || `PAY-${id.slice(-6)}`}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-600">
                          {payment.sale?.saleNo ||
                            payment.saleId ||
                            payment.purchaseId ||
                            "—"}
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-500">
                          <span className="flex items-center gap-2">
                            <CalendarDays size={14} />
                            {payment.paymentDate || payment.createdAt
                              ? new Date(
                                  payment.paymentDate || payment.createdAt!
                                ).toLocaleDateString()
                              : "—"}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-600">
                          {payment.paymentMethod ||
                            payment.method ||
                            "Not specified"}
                        </td>

                        <td className="px-6 py-5 text-sm font-bold text-[#101D35]">
                          ${Number(payment.amount || 0).toFixed(2)}
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${getPaymentStyle(status)}`}
                          >
                            {getPaymentIcon(status)}
                            {status}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <button
                            onClick={() => setSelectedPayment(payment)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#101D35] hover:bg-slate-100"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {selectedPayment && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedPayment(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D9A441]">
                    Payment Details
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-[#101D35]">
                    {selectedPayment.paymentNo || "Payment"}
                  </h2>
                </div>

                <button
                  onClick={() => setSelectedPayment(null)}
                  className="rounded-lg px-3 py-1 text-2xl text-slate-400 hover:bg-slate-100"
                  aria-label="Close payment details"
                >
                  &times;
                </button>
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex justify-between border-b border-slate-100 pb-3">
                  <span className="text-sm text-slate-500">Amount</span>
                  <span className="font-bold text-[#101D35]">
                    ${Number(selectedPayment.amount || 0).toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between border-b border-slate-100 pb-3">
                  <span className="text-sm text-slate-500">Status</span>
                  <span className="font-semibold text-[#101D35]">
                    {selectedPayment.status || "UNKNOWN"}
                  </span>
                </div>

                <div className="flex justify-between border-b border-slate-100 pb-3">
                  <span className="text-sm text-slate-500">Payment Method</span>
                  <span className="font-semibold text-[#101D35]">
                    {selectedPayment.paymentMethod ||
                      selectedPayment.method ||
                      "Not specified"}
                  </span>
                </div>

                <div className="flex justify-between border-b border-slate-100 pb-3">
                  <span className="text-sm text-slate-500">Reference</span>
                  <span className="font-semibold text-[#101D35]">
                    {selectedPayment.reference || "—"}
                  </span>
                </div>

                {selectedPayment.notes && (
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">
                      Notes
                    </p>
                    <p className="mt-2 text-sm text-slate-700">
                      {selectedPayment.notes}
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedPayment(null)}
                className="mt-6 w-full rounded-xl bg-[#101D35] py-3 text-sm font-semibold text-white hover:bg-[#1c3155]"
              >
                Close
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
