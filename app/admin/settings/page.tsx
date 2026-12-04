"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  DollarSign,
  AlertTriangle,
  Save,
  RefreshCw,
  Settings as SettingsIcon,
  CheckCircle2,
} from "lucide-react";

interface SettingsData {
  id?: string | null;
  companyName: string;
  companyEmail: string;
  phone: string;
  address: string;
  currency: string;
  lowStockAlert: number;
}

const DEFAULT_SETTINGS: SettingsData = {
  companyName: "Inventory Pro",
  companyEmail: "",
  phone: "",
  address: "",
  currency: "USD",
  lowStockAlert: 5,
};

export default function SettingsPage() {
  const [form, setForm] = useState<SettingsData>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/settings", {
        method: "GET",
        cache: "no-store",
      });

      const result: {
        settings?: SettingsData;
        message?: string;
      } = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load settings");
      }

      if (result.settings) {
        setForm({
          ...DEFAULT_SETTINGS,
          ...result.settings,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load settings"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  function updateField<K extends keyof SettingsData>(
    field: K,
    value: SettingsData[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName: form.companyName,
          companyEmail: form.companyEmail,
          phone: form.phone,
          address: form.address,
          currency: form.currency,
          lowStockAlert: Number(form.lowStockAlert),
        }),
      });

      const result: {
        message?: string;
        settings?: SettingsData;
      } = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save settings");
      }

      if (result.settings) {
        setForm({
          ...DEFAULT_SETTINGS,
          ...result.settings,
        });
      }

      setSuccess(result.message || "Settings saved successfully");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save settings"
      );
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setForm(DEFAULT_SETTINGS);
    setError("");
    setSuccess("");
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <RefreshCw className="h-5 w-5 animate-spin" />
          Loading settings...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
            <SettingsIcon className="h-4 w-4" />
            Workspace / Settings
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            System Settings
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your company information and inventory preferences.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchSettings()}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw className="h-4 w-4" />
          Reload
        </button>
      </div>

      {/* Feedback */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Company Information */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-100 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-[#741F35]">
              <Building2 className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-semibold text-gray-900">
                Company Information
              </h2>
              <p className="text-sm text-gray-500">
                Basic information about your business.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="companyName"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Company Name
              </label>

              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <input
                  id="companyName"
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(event) =>
                    updateField("companyName", event.target.value)
                  }
                  placeholder="Enter company name"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="companyEmail"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Company Email
              </label>

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <input
                  id="companyEmail"
                  type="email"
                  required
                  value={form.companyEmail}
                  onChange={(event) =>
                    updateField("companyEmail", event.target.value)
                  }
                  placeholder="company@example.com"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="phone"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Phone Number
              </label>

              <div className="relative">
                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    updateField("phone", event.target.value)
                  }
                  placeholder="+252 63 0000000"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="address"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Company Address
              </label>

              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />

                <input
                  id="address"
                  type="text"
                  value={form.address}
                  onChange={(event) =>
                    updateField("address", event.target.value)
                  }
                  placeholder="Enter company address"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Inventory Preferences */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-100 p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-semibold text-gray-900">
                Inventory Preferences
              </h2>
              <p className="text-sm text-gray-500">
                Configure your stock alert preferences.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="currency"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Default Currency
              </label>

              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <select
                  id="currency"
                  value={form.currency}
                  onChange={(event) =>
                    updateField("currency", event.target.value)
                  }
                  className="w-full appearance-none rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10"
                >
                  <option value="USD">USD - US Dollar</option>
                  <option value="SOS">SOS - Somali Shilling</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">GBP - British Pound</option>
                </select>
              </div>

              <p className="mt-1.5 text-xs text-gray-500">
                This saves your preferred currency. It does not convert
                existing transaction amounts.
              </p>
            </div>

            <div>
              <label
                htmlFor="lowStockAlert"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Low Stock Alert Quantity
              </label>

              <input
                id="lowStockAlert"
                type="number"
                min="0"
                max="100000"
                step="1"
                required
                value={form.lowStockAlert}
                onChange={(event) =>
                  updateField(
                    "lowStockAlert",
                    Number(event.target.value)
                  )
                }
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-[#741F35] focus:ring-2 focus:ring-[#741F35]/10"
              />

              <p className="mt-1.5 text-xs text-gray-500">
                Products at or below this quantity can be treated as low
                stock by the system.
              </p>
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button
            type="button"
            onClick={resetForm}
            disabled={saving}
            className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
          >
            Reset Form
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#741F35] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5f192b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}