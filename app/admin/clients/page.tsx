
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertCircle,
  UserRound,
  ShieldCheck,
} from "lucide-react";

interface Client {
  _id?: string;
  id?: string;
  userId: string;
  address?: string | null;
  createdAt: string;
  user: {
    fullName: string;
    email: string;
    phone?: string | null;
    isActive: boolean;
  };
}

interface ClientForm {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  address: string;
}

const emptyForm: ClientForm = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  address: "",
};

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"add" | "edit" | "view" | null>(null);
  const [selected, setSelected] = useState<Client | null>(null);
  const [form, setForm] = useState<ClientForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getId = (client: Client) => client._id || client.id || "";

  async function fetchClients() {
    try {
      setLoading(true);
      const response = await fetch("/api/clients", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load clients");
      }

      setClients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchClients();
  }, []);

  const filteredClients = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return clients;

    return clients.filter((client) =>
      [
        client.user?.fullName,
        client.user?.email,
        client.user?.phone,
        client.address,
      ]
        .filter(Boolean)
        .some((item) => String(item).toLowerCase().includes(value))
    );
  }, [clients, search]);

  const totalClients = clients.length;
  const activeClients = clients.filter((c) => c.user?.isActive).length;
  const inactiveClients = totalClients - activeClients;

  function openAdd() {
    setSelected(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModal("add");
  }

  function openEdit(client: Client) {
    setSelected(client);
    setForm({
      fullName: client.user.fullName || "",
      email: client.user.email || "",
      password: "",
      phone: client.user.phone || "",
      address: client.address || "",
    });
    setError("");
    setSuccess("");
    setModal("edit");
  }

  function openView(client: Client) {
    setSelected(client);
    setError("");
    setModal("view");
  }

  function closeModal() {
    if (saving) return;
    setModal(null);
    setSelected(null);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.fullName.trim()) {
      setError("Full name is required");
      return;
    }

    if (!form.email.trim()) {
      setError("Email is required");
      return;
    }

    if (modal === "add" && form.password.length < 8) {
      setError("Password must contain at least 8 characters");
      return;
    }

    try {
      setSaving(true);

      const isEdit = modal === "edit";
      const url = isEdit
        ? `/api/clients/${getId(selected!)}`
        : "/api/clients";

      const payload = isEdit
        ? {
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            address: form.address.trim(),
          }
        : {
            fullName: form.fullName.trim(),
            email: form.email.trim().toLowerCase(),
            password: form.password,
            phone: form.phone.trim(),
            address: form.address.trim(),
          };

      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save client");
      }

      setModal(null);
      setForm(emptyForm);
      setSuccess(data.message || "Client saved successfully");
      await fetchClients();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function deactivateClient(client: Client) {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate ${client.user.fullName}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/clients/${getId(client)}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to deactivate client");
      }

      setSuccess(data.message || "Client deactivated successfully");
      await fetchClients();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  async function toggleStatus(client: Client) {
    try {
      setError("");
      setSuccess("");

      const response = await fetch(`/api/clients/${getId(client)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !client.user.isActive }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
      }

      setSuccess(data.message || "Client status updated");
      await fetchClients();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <div className="space-y-6 pb-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500">
            <Users size={16} />
            <span>Management</span>
            <span>/</span>
            <span className="text-blue-600">Clients</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#101D3A]">
            Clients
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your customers and their account information.
          </p>
        </div>

        <button
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
        >
          <UserPlus size={18} />
          Add Client
        </button>
      </div>

      {/* Alerts */}
      {success && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {success}
          </div>
          <button onClick={() => setSuccess("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {error && !modal && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            {error}
          </div>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Clients"
          value={totalClients}
          icon={<Users size={21} />}
          color="blue"
          description="All registered clients"
        />
        <StatCard
          title="Active Clients"
          value={activeClients}
          icon={<CheckCircle2 size={21} />}
          color="green"
          description="Currently active accounts"
        />
        <StatCard
          title="Inactive Clients"
          value={inactiveClients}
          icon={<XCircle size={21} />}
          color="orange"
          description="Deactivated accounts"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-[#101D3A]">All Clients</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredClients.length} client(s) found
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
                placeholder="Search clients..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 sm:w-64"
              />
            </div>

            <button
              onClick={fetchClients}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Address</th>
                <th className="px-6 py-4">Joined</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-500">
                    <RefreshCw className="mx-auto mb-3 animate-spin" size={25} />
                    Loading clients...
                  </td>
                </tr>
              ) : filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <Users className="mx-auto mb-3 text-slate-300" size={35} />
                    <p className="font-semibold text-slate-700">
                      No clients found
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      Add a new client or try another search.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => (
                  <tr
                    key={getId(client)}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700">
                          {client.user?.fullName?.charAt(0).toUpperCase() || "C"}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            {client.user?.fullName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            Client account
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-700">
                        {client.user?.email}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {client.user?.phone || "No phone"}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {client.address || "Not provided"}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-500">
                      {client.createdAt
                        ? new Date(client.createdAt).toLocaleDateString()
                        : "—"}
                    </td>

                    <td className="px-6 py-4">
                      <StatusBadge active={client.user?.isActive} />
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <ActionButton
                          title="View client"
                          onClick={() => openView(client)}
                        >
                          <Eye size={17} />
                        </ActionButton>

                        <ActionButton
                          title="Edit client"
                          onClick={() => openEdit(client)}
                        >
                          <Pencil size={16} />
                        </ActionButton>

                        {client.user?.isActive ? (
                          <ActionButton
                            title="Deactivate client"
                            danger
                            onClick={() => deactivateClient(client)}
                          >
                            <Trash2 size={16} />
                          </ActionButton>
                        ) : (
                          <ActionButton
                            title="Activate client"
                            onClick={() => toggleStatus(client)}
                          >
                            <CheckCircle2 size={17} />
                          </ActionButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {(modal === "add" || modal === "edit") && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101D3A]/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#101D3A]">
                  {modal === "add" ? "Add New Client" : "Edit Client"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {modal === "add"
                    ? "Create a new client account."
                    : "Update client information."}
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={17} />
                  {error}
                </div>
              )}

              <div>
                <label className={labelClass}>Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                  placeholder="Enter full name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Email Address *</label>
                <input
                  required
                  type="email"
                  disabled={modal === "edit"}
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="client@example.com"
                  className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100`}
                />
                {modal === "edit" && (
                  <p className="mt-1.5 text-xs text-slate-400">
                    Email address cannot be changed here.
                  </p>
                )}
              </div>

              {modal === "add" && (
                <div>
                  <label className={labelClass}>Password *</label>
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder="Minimum 8 characters"
                    className={inputClass}
                  />
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Phone Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="+252..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Address</label>
                  <input
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="Enter address"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving && <RefreshCw size={16} className="animate-spin" />}
                  {saving
                    ? "Saving..."
                    : modal === "add"
                      ? "Create Client"
                      : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {modal === "view" && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101D3A]/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#101D3A] px-6 py-5 text-white">
              <div>
                <h2 className="font-bold">Client Details</h2>
                <p className="mt-1 text-xs text-slate-300">
                  Account information
                </p>
              </div>
              <button onClick={closeModal} className="rounded-lg p-2 hover:bg-white/10">
                <X size={20} />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-6 flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-2xl font-bold text-blue-700">
                  {selected.user.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#101D3A]">
                    {selected.user.fullName}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">Client</p>
                  <div className="mt-2">
                    <StatusBadge active={selected.user.isActive} />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <DetailRow icon={<Mail size={17} />} label="Email" value={selected.user.email} />
                <DetailRow icon={<Phone size={17} />} label="Phone" value={selected.user.phone || "Not provided"} />
                <DetailRow icon={<MapPin size={17} />} label="Address" value={selected.address || "Not provided"} />
                <DetailRow
                  icon={<CalendarDays size={17} />}
                  label="Joined"
                  value={selected.createdAt ? new Date(selected.createdAt).toLocaleDateString() : "—"}
                />
                <DetailRow
                  icon={<ShieldCheck size={17} />}
                  label="Account role"
                  value="CLIENT"
                />
              </div>

              <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
                <button
                  onClick={closeModal}
                  className="rounded-xl bg-[#101D3A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D315A]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
  description,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "green" | "orange";
  description: string;
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles[color]}`}>
          {icon}
        </div>
        <span className="text-xs font-medium text-slate-400">Overview</span>
      </div>
      <p className="mt-5 text-sm font-medium text-slate-500">{title}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-[#101D3A]">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Inactive
    </span>
  );
}

function ActionButton({
  children,
  title,
  onClick,
  danger = false,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`rounded-lg p-2 transition ${
        danger
          ? "text-slate-400 hover:bg-red-50 hover:text-red-600"
          : "text-slate-400 hover:bg-blue-50 hover:text-blue-600"
      }`}
    >
      {children}
    </button>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="break-words text-sm font-medium text-slate-700">
          {value}
        </p>
      </div>
    </div>
  );
}
