"use client";

import { Suspense, useState, FormEvent, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useCustomerAuth } from "@/context/CustomerAuthContext";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

type Step = "email" | "otp" | "profile";

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-burgundy/20 border-t-burgundy rounded-full" />
      </div>
    }>
      <AuthPageContent />
    </Suspense>
  );
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { customer, loading: authLoading, login, updateProfile } = useCustomerAuth();

  const getRedirectUrl = () => {
    const redirect = searchParams.get("redirect") || "/";
    if (!redirect.startsWith("/") || redirect.startsWith("//")) return "/";
    return redirect;
  };
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  const [profile, setProfile] = useState({
    name: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    if (!authLoading && customer && customer.name && customer.phone) {
      router.push(getRedirectUrl());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, customer, router]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStep("otp");
      setResendTimer(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await login(email, otp);
      if (!result.success) throw new Error(result.error);
      if (result.needsProfile) {
        setStep("profile");
      } else {
        router.push(getRedirectUrl());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResendTimer(60);
      setOtp("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend code");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile.name.trim()) { setError("Name is required"); return; }
    if (!/^[6-9]\d{9}$/.test(profile.phone)) { setError("Enter a valid 10-digit mobile number"); return; }
    if (!profile.addressLine1.trim()) { setError("Address is required"); return; }
    if (!profile.city.trim()) { setError("City is required"); return; }
    if (!profile.state) { setError("State is required"); return; }
    if (!/^\d{6}$/.test(profile.pincode)) { setError("Enter a valid 6-digit pincode"); return; }

    setLoading(true);
    setError("");
    try {
      const result = await updateProfile(profile);
      if (!result.success) throw new Error(result.error);
      router.push(getRedirectUrl());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-gray-800";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-burgundy/20 border-t-burgundy rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        {/* Breadcrumb */}
        <nav className="text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-burgundy">Home</Link>
          <span className="mx-2">&gt;</span>
          <span className="text-burgundy">
            {step === "email" ? "Sign In" : step === "otp" ? "Verify" : "Complete Profile"}
          </span>
        </nav>

        <p className="text-center text-sm text-gray-500 mb-6">
          Continue securely with your email or Google.
        </p>

        <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-6 text-sm">
              {error}
            </div>
          )}

          {/* STEP 1: Email Entry */}
          {step === "email" && (
            <form onSubmit={handleSendOtp}>
              <h1 className="font-heading text-3xl text-burgundy-dark mb-2">Continue</h1>
              <p className="text-gray-500 text-sm mb-6">
                Enter your email to sign in or create an account securely.
              </p>

              <div className="mb-4">
                <label htmlFor="email" className="block text-sm font-bold text-gray-800 mb-2">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                  required
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={loading || !email}
                className="w-full py-3 bg-burgundy text-white rounded-md font-bold text-sm tracking-wide hover:bg-burgundy-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Sending...
                  </span>
                ) : (
                  "Continue with Email"
                )}
              </button>

              {/* OR divider */}
              <div className="flex items-center gap-4 my-6">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-gray-400 text-sm">OR</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              {/* Google button (disabled) */}
              <button
                type="button"
                disabled
                className="w-full py-3 bg-blue-600 text-white rounded-md font-medium text-sm flex items-center justify-center gap-3 opacity-50 cursor-not-allowed"
                title="Coming soon"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#fff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                  <path fill="#fff" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#fff" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#fff" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Continue with Google
              </button>
            </form>
          )}

          {/* STEP 2: OTP Verification */}
          {step === "otp" && (
            <form onSubmit={handleVerifyOtp}>
              <h1 className="font-heading text-3xl text-burgundy-dark mb-2">Enter Verification Code</h1>
              <p className="text-gray-500 text-sm mb-6">
                We&apos;ve sent a 6-digit code to <strong className="text-gray-700">{email}</strong>
              </p>

              <div className="mb-6">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className={`${inputClass} text-center text-2xl tracking-[0.5em] font-mono`}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3 bg-burgundy text-white rounded-md font-bold text-sm tracking-wide hover:bg-burgundy-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Verifying...
                  </span>
                ) : (
                  "Verify Code"
                )}
              </button>

              <div className="flex items-center justify-between mt-4 text-sm">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendTimer > 0 || loading}
                  className="text-burgundy hover:underline disabled:text-gray-400 disabled:no-underline"
                >
                  {resendTimer > 0 ? `Resend code in ${resendTimer}s` : "Resend code"}
                </button>
                <button
                  type="button"
                  onClick={() => { setStep("email"); setOtp(""); setError(""); }}
                  className="text-gray-500 hover:text-burgundy"
                >
                  Use a different email
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Profile Completion */}
          {step === "profile" && (
            <form onSubmit={handleSaveProfile}>
              <h1 className="font-heading text-3xl text-burgundy-dark mb-2">Complete Your Profile</h1>
              <p className="text-gray-500 text-sm mb-6">
                Add your details so we can auto-fill them on your orders.
              </p>

              <div className="space-y-4">
                <div>
                  <label htmlFor="name" className={labelClass}>Full Name *</label>
                  <input id="name" type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Enter your full name" className={inputClass} required />
                </div>

                <div>
                  <label htmlFor="phone" className={labelClass}>Phone Number *</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 bg-gray-100 border border-r-0 border-gray-300 rounded-l-md text-gray-500 text-sm">+91</span>
                    <input id="phone" type="tel" maxLength={10} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="9876543210" className={`${inputClass} rounded-l-none`} required />
                  </div>
                </div>

                <div>
                  <label htmlFor="addressLine1" className={labelClass}>Address Line 1 *</label>
                  <input id="addressLine1" type="text" value={profile.addressLine1} onChange={(e) => setProfile({ ...profile, addressLine1: e.target.value })} placeholder="House/Flat No., Building, Street" className={inputClass} required />
                </div>

                <div>
                  <label htmlFor="addressLine2" className={labelClass}>Address Line 2</label>
                  <input id="addressLine2" type="text" value={profile.addressLine2} onChange={(e) => setProfile({ ...profile, addressLine2: e.target.value })} placeholder="Landmark, Area (optional)" className={inputClass} />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="city" className={labelClass}>City *</label>
                    <input id="city" type="text" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} placeholder="City" className={inputClass} required />
                  </div>
                  <div>
                    <label htmlFor="state" className={labelClass}>State *</label>
                    <select id="state" value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} className={inputClass} required>
                      <option value="">Select</option>
                      {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pincode" className={labelClass}>Pincode *</label>
                    <input id="pincode" type="text" maxLength={6} value={profile.pincode} onChange={(e) => setProfile({ ...profile, pincode: e.target.value })} placeholder="500001" className={inputClass} required />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 mt-6 bg-burgundy text-white rounded-md font-bold text-sm tracking-wide hover:bg-burgundy-dark transition-colors disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save & Continue"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
