
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  LockKeyhole,
  Save,
  X,
  Eye,
  EyeOff,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Pencil,
} from "lucide-react";

type ClientProfile = {
  id: string;
  userId: string;
  address: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    role: string;
    isActive?: boolean;
  };
};

type ProfileResponse =
  | ClientProfile
  | { client: ClientProfile }
  | { message?: string };

type ProfileForm = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  currentPassword: string;
  password: string;
  confirmPassword: string;
};

const initialForm: ProfileForm = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  currentPassword: "",
  password: "",
  confirmPassword: "",
};

export default function ClientProfilePage() {
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadProfile() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/clients", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = (await response.json()) as ProfileResponse;

      if (!response.ok) {
        throw new Error(
          "message" in data
            ? data.message || "Failed to load profile"
            : "Failed to load profile"
        );
      }

      const current =
        "client" in data ? data.client : data;

      if (!current || !current.id || !current.user) {
        throw new Error("Client profile not found");
      }

      setProfile(current);

      setForm((previous) => ({
        ...previous,
        fullName: current.user.fullName ?? "",
        email: current.user.email ?? "",
        phone: current.user.phone ?? "",
        address: current.address ?? "",
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProfile();
  }, []);

  function updateField(
    field: keyof ProfileForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function handleEdit() {
    setError("");
    setSuccess("");
    setIsEditing(true);
  }

  function handleCancel() {
    if (!profile) return;

    setForm({
      fullName: profile.user.fullName ?? "",
      email: profile.user.email ?? "",
      phone: profile.user.phone ?? "",
      address: profile.address ?? "",
      currentPassword: "",
      password: "",
      confirmPassword: "",
    });

    setIsEditing(false);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!isEditing || !profile) return;

    setError("");
    setSuccess("");

    if (!form.fullName.trim()) {
      setError("Full name is required.");
      return;
    }

    if (form.password || form.currentPassword || form.confirmPassword) {
      if (!form.currentPassword) {
        setError("Please enter your current password.");
        return;
      }

      if (!form.password) {
        setError("Please enter your new password.");
        return;
      }

      if (form.password.length < 8) {
        setError("New password must be at least 8 characters.");
        return;
      }

      if (form.password !== form.confirmPassword) {
        setError("New passwords do not match.");
        return;
      }
    }

    const body: Record<string, string> = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
    };

    if (form.password) {
      body.currentPassword = form.currentPassword;
      body.password = form.password;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `/api/clients/${profile.id}`,
        {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      const data = (await response.json()) as {
        message?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update profile."
        );
      }

      setSuccess("Your profile has been updated successfully.");
      setIsEditing(false);

      setForm((previous) => ({
        ...previous,
        currentPassword: "",
        password: "",
        confirmPassword: "",
      }));

      await loadProfile();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#D9A441] focus:ring-2 focus:ring-[#D9A441]/20";

  const readOnlyClass = !isEditing
    ? "cursor-default bg-gray-50"
    : "";

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#101D35]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 text-center">
        <UserRound className="mx-auto mb-4 h-12 w-12 text-gray-400" />

        <h2 className="text-xl font-bold text-[#101D35]">
          Profile unavailable
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          {error || "Unable to load your profile."}
        </p>

        <button
          type="button"
          onClick={() => void loadProfile()}
          className="mt-5 rounded-lg bg-[#101D35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D3154]"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Page Heading */}
        <div className="mb-8">
          <p className="text-sm font-semibold tracking-wider text-[#D9A441]">
            MY ACCOUNT
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#101D35]">
            My Profile
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            View and manage your personal information.
          </p>
        </div>

        {/* Profile Overview */}
        <div className="mb-7 flex flex-col items-center gap-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:flex-row">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#101D35] text-3xl font-bold text-white">
            {form.fullName.charAt(0).toUpperCase() || "C"}
          </div>

          <div className="text-center sm:text-left">
            <h2 className="text-xl font-bold text-[#101D35]">
              {profile.user.fullName}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {profile.user.email}
            </p>

            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#D9A441]/10 px-3 py-1 text-xs font-semibold text-[#9A6B16]">
              <ShieldCheck size={14} />
              Client Account
            </span>
          </div>

          <div className="sm:ml-auto">
            {!isEditing && (
              <button
                type="button"
                onClick={handleEdit}
                className="inline-flex items-center gap-2 rounded-xl bg-[#101D35] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1D3154]"
              >
                <Pencil size={16} />
                Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-7">

          {/* Personal Information */}
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-7 flex items-center gap-3 border-b border-gray-100 pb-5">
              <div className="rounded-xl bg-[#101D35]/5 p-3 text-[#101D35]">
                <UserRound size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#101D35]">
                  Personal Information
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Your personal account details.
                </p>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">

              {/* Full Name */}
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Full Name
                </label>

                <input
                  type="text"
                  className={`${inputClass} ${readOnlyClass}`}
                  value={form.fullName}
                  onChange={(e) =>
                    updateField("fullName", e.target.value)
                  }
                  readOnly={!isEditing}
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="email"
                    className={`${inputClass} cursor-not-allowed bg-gray-50 pl-11`}
                    value={form.email}
                    readOnly
                  />
                </div>

                <p className="mt-1.5 text-xs text-gray-400">
                  Email address cannot be changed.
                </p>
              </div>

              {/* Phone */}
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Phone Number
                </label>

                <div className="relative">
                  <Phone
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="tel"
                    className={`${inputClass} pl-11 ${readOnlyClass}`}
                    value={form.phone}
                    onChange={(e) =>
                      updateField("phone", e.target.value)
                    }
                    readOnly={!isEditing}
                  />
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Account Role
                </label>

                <input
                  type="text"
                  className={`${inputClass} cursor-not-allowed bg-gray-50`}
                  value="Client"
                  readOnly
                />
              </div>

              {/* Address */}
              <div className="sm:col-span-2">
                <label className="text-sm font-semibold text-gray-700">
                  Delivery Address
                </label>

                <div className="relative">
                  <MapPin
                    size={17}
                    className="absolute left-4 top-4 text-gray-400"
                  />

                  <textarea
                    className={`${inputClass} min-h-24 resize-y pl-11 ${readOnlyClass}`}
                    value={form.address}
                    onChange={(e) =>
                      updateField("address", e.target.value)
                    }
                    readOnly={!isEditing}
                    rows={3}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Change Password */}
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-7 flex items-center gap-3 border-b border-gray-100 pb-5">
              <div className="rounded-xl bg-[#D9A441]/10 p-3 text-[#A77720]">
                <LockKeyhole size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#101D35]">
                  Change Password
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Leave these fields empty if you do not want to change your password.
                </p>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">

              {/* Current Password */}
              <div className="sm:col-span-2">
                <label className="text-sm font-semibold text-gray-700">
                  Current Password
                </label>

                <div className="relative">
                  <input
                    type={showPasswords ? "text" : "password"}
                    className={`${inputClass} pr-12 ${readOnlyClass}`}
                    value={form.currentPassword}
                    onChange={(e) =>
                      updateField("currentPassword", e.target.value)
                    }
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    disabled={!isEditing}
                  />

                  <button
                    type="button"
                    disabled={!isEditing}
                    onClick={() =>
                      setShowPasswords((previous) => !previous)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#101D35] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Toggle password visibility"
                  >
                    {showPasswords ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  New Password
                </label>

                <input
                  type={showPasswords ? "text" : "password"}
                  className={`${inputClass} ${readOnlyClass}`}
                  value={form.password}
                  onChange={(e) =>
                    updateField("password", e.target.value)
                  }
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  disabled={!isEditing}
                />
              </div>

              {/* Confirm Password */}
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Confirm New Password
                </label>

                <input
                  type={showPasswords ? "text" : "password"}
                  className={`${inputClass} ${readOnlyClass}`}
                  value={form.confirmPassword}
                  onChange={(e) =>
                    updateField("confirmPassword", e.target.value)
                  }
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  disabled={!isEditing}
                />
              </div>
            </div>
          </section>

          {/* Actions */}
          {isEditing && (
            <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                <X size={17} />
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#101D35] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#1D3154] disabled:cursor-not-allowed disabled:opacity-60"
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
    </div>
  );
}
