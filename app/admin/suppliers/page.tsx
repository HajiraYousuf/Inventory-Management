
"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Truck,
  Users,
  Building2,
  Phone,
  Mail,
  MapPin,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";

interface Supplier {
  _id?: string;
  id?: string;
  userId: string;
  companyName?: string | null;
  address?: string | null;
  createdAt: string;
  user: {
    fullName: string;
    email: string;
    phone?: string | null;
    isActive: boolean;
  };
}

interface SupplierForm {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  companyName: string;
  address: string;
}

const emptyForm: SupplierForm = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  companyName: "",
  address: "",
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierForm>(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSuppliers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/suppliers", {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load suppliers");
      }

      setSuppliers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const filteredSuppliers = suppliers.filter((supplier) => {
    const value = search.toLowerCase();

    return (
      supplier.user?.fullName?.toLowerCase().includes(value) ||
      supplier.user?.email?.toLowerCase().includes(value) ||
      supplier.companyName?.toLowerCase().includes(value) ||
      supplier.user?.phone?.toLowerCase().includes(value)
    );
  });

  const activeCount = suppliers.filter((s) => s.user?.isActive).length;
  const inactiveCount = suppliers.length - activeCount;

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (supplier: Supplier) => {
    const id = supplier._id || supplier.id;
    if (!id) return;

    setEditingId(id);
    setForm({
      fullName: supplier.user?.fullName || "",
      email: supplier.user?.email || "",
      password: "",
      phone: supplier.user?.phone || "",
      companyName: supplier.companyName || "",
      address: supplier.address || "",
    });
    setError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.fullName.trim() || !form.email.trim()) {
      setError("Full name and email are required");
      return;
    }

    if (!editingId && form.password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    try {
      setSaving(true);

      const url = editingId
        ? `/api/suppliers/${editingId}`
        : "/api/suppliers";

      const method = editingId ? "PUT" : "POST";

      const payload = editingId
        ? {
            fullName: form.fullName,
            phone: form.phone,
            companyName: form.companyName,
            address: form.address,
          }
        : form;

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save supplier");
      }

      setModalOpen(false);
      setForm(emptyForm);
      setSuccess(data.message || "Supplier saved successfully");
      await loadSuppliers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (supplier: Supplier) => {
    const id = supplier._id || supplier.id;
    if (!id) return;

    const confirmed = window.confirm(
      `Deactivate supplier "${supplier.user?.fullName}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      const response = await fetch(`/api/suppliers/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to deactivate supplier");
      }

      setSuccess(data.message || "Supplier deactivated successfully");
      await loadSuppliers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Suppliers
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage supplier accounts and company information.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Supplier
        </button>
      </div>

      {/* Alerts */}
      {error && !modalOpen && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={() => setError("")}><X className="h-4 w-4" /></button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
          <button onClick={() => setSuccess("")}><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Suppliers"
          value={suppliers.length}
          icon={Truck}
          color="blue"
        />
        <StatCard
          title="Active Suppliers"
          value={activeCount}
          icon={Users}
          color="emerald"
        />
        <StatCard
          title="Inactive Suppliers"
          value={inactiveCount}
          icon={Building2}
          color="amber"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-slate-900">All Suppliers</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredSuppliers.length} supplier(s) found
            </p>
          </div>

          <div className="flex gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search suppliers..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <button
              onClick={loadSuppliers}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-blue-600"
              aria-label="Refresh suppliers"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Supplier</th>
                <th className="px-5 py-4">Company</th>
                <th className="px-5 py-4">Contact</th>
                <th className="px-5 py-4">Address</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-sm text-slate-400">
                    Loading suppliers...
                  </td>
                </tr>
              ) : filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center">
                    <Truck className="mx-auto mb-3 h-9 w-9 text-slate-300" />
                    <p className="text-sm font-semibold text-slate-700">
                      No suppliers found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Add a supplier or try another search.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((supplier) => {
                  const id = supplier._id || supplier.id || supplier.userId;

                  return (
                    <tr key={id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">
                            {supplier.user?.fullName?.charAt(0)?.toUpperCase() || "S"}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {supplier.user?.fullName || "—"}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Supplier account
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {supplier.companyName || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <p className="flex items-center gap-2 text-xs text-slate-600">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {supplier.user?.email || "—"}
                        </p>
                        <p className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {supplier.user?.phone || "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        <span className="flex max-w-[170px] items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{supplier.address || "—"}</span>
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          supplier.user?.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            supplier.user?.isActive ? "bg-emerald-500" : "bg-slate-400"
                          }`} />
                          {supplier.user?.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setSelectedSupplier(supplier)}
                            title="View supplier"
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(supplier)}
                            title="Edit supplier"
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(supplier)}
                            title="Deactivate supplier"
                            disabled={!supplier.user?.isActive}
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Supplier" : "Add New Supplier"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {editingId
                    ? "Update supplier and company information."
                    : "Create a supplier account and company profile."}
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-blue-600">
                  Account Information
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Full Name *">
                    <input
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Enter full name"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Email Address *">
                    <input
                      required
                      type="email"
                      disabled={!!editingId}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="supplier@example.com"
                      className={`${inputClass} disabled:bg-slate-100`}
                    />
                  </FormField>

                  <FormField label="Phone Number">
                    <input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+252..."
                      className={inputClass}
                    />
                  </FormField>

                  {!editingId && (
                    <FormField label="Password *">
                      <div className="relative">
                        <input
                          required
                          minLength={8}
                          type={showPassword ? "text" : "password"}
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          placeholder="Minimum 8 characters"
                          className={`${inputClass} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword
                            ? <EyeOff className="h-4 w-4" />
                            : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </FormField>
                  )}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-blue-600">
                  Company Information
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Company Name">
                    <input
                      value={form.companyName}
                      onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                      placeholder="Company name"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Company Address">
                    <input
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Enter address"
                      className={inputClass}
                    />
                  </FormField>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Supplier Modal */}
      {selectedSupplier && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h2 className="font-bold text-slate-900">Supplier Details</h2>
              <button onClick={() => setSelectedSupplier(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-lg font-bold text-blue-700">
                  {selectedSupplier.user?.fullName?.charAt(0)?.toUpperCase() || "S"}
                </div>
                <div>
                  <p className="font-bold text-slate-900">{selectedSupplier.user?.fullName}</p>
                  <p className="text-xs text-slate-500">{selectedSupplier.companyName || "Supplier"}</p>
                </div>
              </div>

              <DetailRow icon={Mail} label="Email" value={selectedSupplier.user?.email} />
              <DetailRow icon={Phone} label="Phone" value={selectedSupplier.user?.phone} />
              <DetailRow icon={Building2} label="Company" value={selectedSupplier.companyName} />
              <DetailRow icon={MapPin} label="Address" value={selectedSupplier.address} />

              <div className="border-t border-slate-100 pt-4">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                  selectedSupplier.user?.isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}>
                  {selectedSupplier.user?.isActive ? "Active Account" : "Inactive Account"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10";

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-[11px] text-slate-400">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-slate-700">{value || "—"}</p>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  color: "blue" | "emerald" | "amber";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
    </div>
  );
}
