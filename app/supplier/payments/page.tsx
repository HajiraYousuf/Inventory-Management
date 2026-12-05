
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  Search,
  Wallet,
  CreditCard,
  CalendarDays,
  CheckCircle2,
  Clock,
  Receipt,
  Banknote,
} from "lucide-react";

type Payment = {
  id: string;
  paymentNo: string;
  saleId: string | null;
  purchaseId: string | null;
  recordedById: string;
  amount: number;
  method: string;
  status: string;
  reference: string | null;
  notes: string | null;
  paymentDate: string;
  createdAt: string;
};

function formatMoney(amount: number) {
  return `$${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getPaymentStatus(status: string) {
  const normalized = status.toUpperCase();

  if (normalized === "COMPLETED" || normalized === "PAID") {
    return {
      label: "Completed",
      className: "bg-green-50 text-green-700",
      icon: CheckCircle2,
    };
  }

  if (normalized === "PENDING") {
    return {
      label: "Pending",
      className: "bg-amber-50 text-amber-700",
      icon: Clock,
    };
  }

  return {
    label: status || "Unknown",
    className: "bg-slate-100 text-slate-600",
    icon: Clock,
  };
}

function normalizePayments(data: unknown): Payment[] {
  let records: unknown[] = [];

  if (Array.isArray(data)) {
    records = data;
  } else if (
    data &&
    typeof data === "object" &&
    "payments" in data &&
    Array.isArray(data.payments)
  ) {
    records = data.payments;
  }

  return records.filter(
    (item): item is Payment =>
      !!item &&
      typeof item === "object" &&
      "id" in item &&
      "amount" in item &&
      "paymentNo" in item
  );
}

export default function SupplierPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/payments", {
        method: "GET",
        cache: "no-store",
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        const message =
          data &&
          typeof data === "object" &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "Unable to load payments.";

        throw new Error(message);
      }

      setPayments(normalizePayments(data));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading payments."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPayments();
  }, [fetchPayments]);

  const totalPaid = useMemo(
    () =>
      payments
        .filter((payment) =>
          ["COMPLETED", "PAID"].includes(
            payment.status.toUpperCase()
          )
        )
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    [payments]
  );

  const pendingAmount = useMemo(
    () =>
      payments
        .filter(
          (payment) =>
            payment.status.toUpperCase() === "PENDING"
        )
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    [payments]
  );

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return payments;

    return payments.filter((payment) =>
      [
        payment.paymentNo,
        payment.method,
        payment.status,
        payment.reference || "",
        payment.purchaseId || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [payments, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Payments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View payments recorded for your purchase orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchPayments()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Payments
            </p>
            <div className="rounded-lg bg-blue-50 p-2.5">
              <Wallet className="text-blue-600" size={21} />
            </div>
          </div>

          <p className="mt-4 text-2xl font-bold text-slate-900">
            {formatMoney(totalPaid)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Successfully completed payments
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Payment Records
            </p>
            <div className="rounded-lg bg-purple-50 p-2.5">
              <Receipt className="text-purple-600" size={21} />
            </div>
          </div>

          <p className="mt-4 text-2xl font-bold text-slate-900">
            {payments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Total payment transactions
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Pending Payments
            </p>
            <div className="rounded-lg bg-amber-50 p-2.5">
              <Clock className="text-amber-600" size={21} />
            </div>
          </div>

          <p className="mt-4 text-2xl font-bold text-slate-900">
            {formatMoney(pendingAmount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Payments awaiting completion
          </p>
        </div>
      </div>

      {/* Payment history */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">
              Payment History
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Payment transactions associated with your purchases.
            </p>
          </div>

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search payments..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 sm:w-64"
            />
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <RefreshCw size={18} className="animate-spin" />
            Loading payments...
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Banknote size={38} className="text-slate-300" />

            <h3 className="mt-3 font-semibold text-slate-800">
              No payments found
            </h3>

            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Payments recorded by the administrator for your purchase
              orders will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">
                    Payment ID
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Purchase
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Payment Date
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Method
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Amount
                  </th>
                  <th className="px-5 py-4 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((payment) => {
                  const status = getPaymentStatus(payment.status);
                  const StatusIcon = status.icon;

                  return (
                    <tr
                      key={payment.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {payment.paymentNo}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {payment.purchaseId
                          ? `#${payment.purchaseId.slice(-8)}`
                          : "—"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays size={15} />
                          {formatDate(
                            payment.paymentDate || payment.createdAt
                          )}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {payment.method || "—"}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                        {formatMoney(payment.amount)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                        >
                          <StatusIcon size={14} />
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredPayments.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredPayments.length} of {payments.length} payments
          </div>
        )}
      </div>
    </div>
  );
}
