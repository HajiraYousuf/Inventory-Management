
"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  User,
  Mail,
  Phone,
  Building2,
  MapPin,
  ShieldCheck,
  Pencil,
  Save,
  X,
  Loader2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  LockKeyhole,
} from "lucide-react";

type SupplierApiItem = {
  id: string;
  companyName?: string;
  address?: string;
  user: {
    fullName?: string;
    email?: string;
    phone?: string;
    isActive?: boolean;
  };
};

type SupplierProfile = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  companyName: string;
  address: string;
  isActive: boolean;
};

type ProfileForm = {
  fullName: string;
  phone: string;
  companyName: string;
  address: string;
};

const initialForm: ProfileForm = {
  fullName: "",
  phone: "",
  companyName: "",
  address: "",
};

export default function SupplierProfilePage() {
  const [profile, setProfile] = useState<SupplierProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchProfile = useCallback(async (): Promise<boolean> => {
    try {
      setError("");

      const response = await fetch("/api/suppliers", {
        method: "GET",
        cache: "no-store",
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "Failed to load supplier profile.";

        throw new Error(message);
      }

      const suppliers = Array.isArray(data)
        ? (data as SupplierApiItem[])
        : typeof data === "object" &&
            data !== null &&
            "suppliers" in data &&
            Array.isArray(data.suppliers)
          ? (data.suppliers as SupplierApiItem[])
          : [];

      if (!suppliers[0]) {
        throw new Error("Supplier profile not found.");
      }

      const result = suppliers[0];

      const supplierProfile: SupplierProfile = {
        id: result.id,
        fullName: result.user?.fullName ?? "",
        email: result.user?.email ?? "",
        phone: result.user?.phone ?? "",
        companyName: result.companyName ?? "",
        address: result.address ?? "",
        isActive: result.user?.isActive ?? false,
      };

      setProfile(supplierProfile);

      setForm({
        fullName: supplierProfile.fullName,
        phone: supplierProfile.phone,
        companyName: supplierProfile.companyName,
        address: supplierProfile.address,
      });

      return true;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your profile."
      );
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  const handleChange = (field: keyof ProfileForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleEdit = () => {
    if (!profile) return;

    setForm({
      fullName: profile.fullName,
      phone: profile.phone,
      companyName: profile.companyName,
      address: profile.address,
    });

    setError("");
    setSuccess("");
    setEditing(true);
  };

  const handleCancel = () => {
    if (!profile) return;

    setForm({
      fullName: profile.fullName,
      phone: profile.phone,
      companyName: profile.companyName,
      address: profile.address,
    });

    setEditing(false);
    setError("");
    setSuccess("");
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!profile) return;

    if (!form.fullName.trim()) {
      setError("Full name is required.");
      return;
    }

    if (form.fullName.trim().length < 2) {
      setError("Full name must contain at least 2 characters.");
      return;
    }

    if (form.companyName.trim().length > 100) {
      setError("Company name cannot exceed 100 characters.");
      return;
    }

    if (form.phone.trim().length > 30) {
      setError("Phone number cannot exceed 30 characters.");
      return;
    }

    if (form.address.trim().length > 250) {
      setError("Address cannot exceed 250 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(`/api/suppliers/${profile.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          companyName: form.companyName.trim(),
          address: form.address.trim(),
        }),
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "Failed to update profile.";

        throw new Error(message);
      }

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");

      await fetchProfile();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    setSuccess("");
    await fetchProfile();
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-9 w-9 animate-spin text-[#101D35]" />
          <p className="text-sm font-medium text-gray-500">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />

          <h2 className="text-lg font-bold text-gray-900">
            Unable to Load Profile
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {error || "Your supplier profile could not be found."}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#101D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1c3155]"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-gray-500">
            Account Management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#101D35] sm:text-3xl">
            My Profile
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            View and manage your supplier account information.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Success Message */}
      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <CheckCircle2 size={19} />
          <span>{success}</span>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      {/* Profile Overview */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="bg-[#101D35] px-6 py-8 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white">
              <User size={38} />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-bold text-white sm:text-2xl">
                {profile.fullName || "Supplier"}
              </h2>

              <p className="mt-1 truncate text-sm text-gray-300">
                {profile.email}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                  <Building2 size={13} />
                  Supplier Account
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    profile.isActive
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      profile.isActive ? "bg-green-600" : "bg-red-600"
                    }`}
                  />
                  {profile.isActive ? "Active Account" : "Inactive Account"}
                </span>
              </div>
            </div>

            {!editing && (
              <button
                type="button"
                onClick={handleEdit}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#101D35] transition hover:bg-gray-100"
              >
                <Pencil size={16} />
                Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSave}>
          <div className="p-6 sm:p-8">
            <div className="mb-7 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Personal Information
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Your account and business details.
                </p>
              </div>

              {editing && (
                <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  Editing Mode
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Full Name */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <User size={16} className="text-gray-400" />
                  Full Name
                </label>

                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  disabled={!editing || saving}
                  required
                  maxLength={100}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#101D35] focus:bg-white focus:ring-2 focus:ring-[#101D35]/10 disabled:cursor-not-allowed disabled:opacity-80"
                />
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Mail size={16} className="text-gray-400" />
                  Email Address
                </label>

                <div className="relative">
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="w-full rounded-xl border border-gray-200 bg-gray-100 px-4 py-3 pr-11 text-sm text-gray-500 outline-none"
                  />

                  <LockKeyhole
                    size={16}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                </div>

                <p className="mt-1.5 text-xs text-gray-400">
                  Email address cannot be changed here.
                </p>
              </div>

              {/* Phone */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Phone size={16} className="text-gray-400" />
                  Phone Number
                </label>

                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  disabled={!editing || saving}
                  maxLength={30}
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#101D35] focus:bg-white focus:ring-2 focus:ring-[#101D35]/10 disabled:cursor-not-allowed disabled:opacity-80"
                />
              </div>

              {/* Company Name */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Building2 size={16} className="text-gray-400" />
                  Company Name
                </label>

                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) =>
                    handleChange("companyName", e.target.value)
                  }
                  disabled={!editing || saving}
                  maxLength={100}
                  placeholder="Enter company name"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#101D35] focus:bg-white focus:ring-2 focus:ring-[#101D35]/10 disabled:cursor-not-allowed disabled:opacity-80"
                />
              </div>

              {/* Address */}
              <div className="md:col-span-2">
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <MapPin size={16} className="text-gray-400" />
                  Business Address
                </label>

                <textarea
                  value={form.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                  disabled={!editing || saving}
                  maxLength={250}
                  rows={3}
                  placeholder="Enter your business address"
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#101D35] focus:bg-white focus:ring-2 focus:ring-[#101D35]/10 disabled:cursor-not-allowed disabled:opacity-80"
                />
              </div>
            </div>
          </div>

          {/* Account Information */}
          <div className="border-t border-gray-100 bg-gray-50/70 px-6 py-6 sm:px-8">
            <div className="mb-5 flex items-center gap-2">
              <ShieldCheck size={19} className="text-[#101D35]" />
              <h3 className="font-bold text-gray-900">
                Account Information
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  Account Role
                </p>
                <p className="mt-2 text-sm font-semibold text-gray-800">
                  Supplier
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  Account Status
                </p>
                <p
                  className={`mt-2 text-sm font-semibold ${
                    profile.isActive ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {profile.isActive ? "Active" : "Inactive"}
                </p>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          {editing && (
            <div className="flex flex-col-reverse gap-3 border-t border-gray-100 px-6 py-5 sm:flex-row sm:justify-end sm:px-8">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                <X size={17} />
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#101D35] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#1c3155] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Security Note */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#101D35]" />

        <div>
          <h4 className="text-sm font-bold text-[#101D35]">
            Account Security
          </h4>
          <p className="mt-1 text-sm leading-6 text-gray-600">
            Your email address, account role, and account status are protected.
            Contact the system administrator if you need help with these
            account details.
          </p>
        </div>
      </div>
    </div>
  );
}
