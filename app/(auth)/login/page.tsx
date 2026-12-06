
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Email ama password-ka aad gelisay waa khalad.");
        setLoading(false);
        return;
      }


    const role = data.user?.role;

    if (role === "ADMIN") {
      router.replace("/admin/dashboard");
    } else if (role === "SUPPLIER") {
      router.replace("/supplier/dashboard");
    } else if (role === "CLIENT") {
      const params = new URLSearchParams(window.location.search);
      const returnUrl = params.get("returnUrl");

      // Only allow internal client portal URLs.
      const safeReturnUrl =
        returnUrl &&
        returnUrl.startsWith("/client/products/") &&
        !returnUrl.startsWith("//")
          ? returnUrl
          : "/client/products";

      router.replace(safeReturnUrl);
    } else {
      setError("Account role-ka lama aqoonsan.");
      setLoading(false);
      return;
    }

    router.refresh();
    } catch {
      setError("Network error ayaa dhacay. Fadlan mar kale isku day.");
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-slate-50/70 py-3 pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#263B60] focus:bg-white focus:ring-2 focus:ring-[#263B60]/10";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F3F5F9] px-4 py-6">

      <div className="w-full max-w-[430px]">

        {/* Brand */}
        <div className="mb-5 flex items-center justify-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101D35] text-white shadow-md">
            <Package size={22} />
          </div>

          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-[#101D35]">
              INVENTORY <span className="text-blue-600">PRO</span>
            </h2>
            <p className="text-[10px] font-medium tracking-[2px] text-slate-400">
              MANAGEMENT SYSTEM
            </p>
          </div>
        </div>

        {/* Login Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_15px_50px_rgba(16,29,53,0.08)]">

          {/* Header */}
          <div className="border-b border-slate-100 px-7 py-7 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#263B60]">
              <ShieldCheck size={24} />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#101D35]">
              Welcome Back
            </h1>

            <p className="mt-1.5 text-sm text-slate-500">
              Sign in to access your Inventory Pro account.
            </p>
          </div>

          <div className="px-7 py-7">

            {/* Error */}
            {error && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Email Address
                </label>

                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={inputClass}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-[#101D35]"
                  >
                    {showPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#101D35] px-5 py-3 text-sm font-semibold text-white shadow-md shadow-[#101D35]/10 transition hover:bg-[#1C3154] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            {/* Register */}
            <div className="mt-6 border-t border-slate-100 pt-5 text-center">
              <p className="text-sm text-slate-500">
                Don't have an account?{" "}
                <Link
                  href="/register"
                  className="font-bold text-[#1D3A68] transition hover:text-blue-600"
                >
                  Create Account
                </Link>
              </p>
            </div>
          </div>
        </div>

        <p className="mt-5 text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} Inventory Pro Management System. All rights reserved.
        </p>
      </div>
    </main>
  );
}
