"use client";

import { useState, useEffect, FormEvent } from "react";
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

export default function ProfilePage() {
  const { customer, loading: authLoading, updateProfile, logout } = useCustomerAuth();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    if (customer) {
      setForm({
        name: customer.name || "",
        phone: customer.phone || "",
        addressLine1: customer.addressLine1 || "",
        addressLine2: customer.addressLine2 || "",
        city: customer.city || "",
        state: customer.state || "",
        pincode: customer.pincode || "",
      });
    }
  }, [customer]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError("Name is required"); return; }
    if (!/^[6-9]\d{9}$/.test(form.phone)) { setError("Enter a valid 10-digit mobile number"); return; }
    if (!form.addressLine1.trim()) { setError("Address is required"); return; }
    if (!form.city.trim()) { setError("City is required"); return; }
    if (!form.state) { setError("State is required"); return; }
    if (!/^\d{6}$/.test(form.pincode)) { setError("Enter a valid 6-digit pincode"); return; }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const result = await updateProfile(form);
      if (!result.success) throw new Error(result.error);
      setSuccess("Profile updated successfully!");
      setEditing(false);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setError("");
    if (customer) {
      setForm({
        name: customer.name || "",
        phone: customer.phone || "",
        addressLine1: customer.addressLine1 || "",
        addressLine2: customer.addressLine2 || "",
        city: customer.city || "",
        state: customer.state || "",
        pincode: customer.pincode || "",
      });
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-burgundy/20 border-t-burgundy rounded-full" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-12 px-4">
        <div className="text-center max-w-md">
          <svg className="w-16 h-16 text-burgundy/30 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <h2 className="font-heading text-2xl text-burgundy-dark mb-2">Sign in to view your profile</h2>
          <p className="text-gray-500 text-sm mb-6">
            Sign in with your email to manage your profile and delivery details.
          </p>
          <Link
            href={`/auth?redirect=${encodeURIComponent("/profile")}`}
            className="inline-block px-6 py-3 bg-burgundy text-white rounded-lg font-medium hover:bg-burgundy-dark transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const inputClass = "w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition-colors text-gray-800";
  const readOnlyClass = "w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-md text-gray-600";
  const labelClass = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link href="/" className="hover:text-burgundy transition-colors">Home</Link>
        <span>/</span>
        <span className="text-gray-800 font-medium">My Profile</span>
      </nav>

      <div className="flex items-center justify-between mb-6">
        <h1 className="section-title mb-0">My Profile</h1>
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="px-4 py-2 text-sm font-medium text-burgundy border border-burgundy/30 rounded-lg hover:bg-burgundy hover:text-white transition-colors"
          >
            Edit Profile
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-6">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm mb-6">
          {success}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Email (non-editable) */}
        <div className="px-6 py-4 border-b border-gray-100 bg-cream/30">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-burgundy/10 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-burgundy" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <p className="font-medium text-gray-800">{customer.name || "Customer"}</p>
              <p className="text-sm text-gray-500">{customer.email}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name *</label>
              {editing ? (
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} required />
              ) : (
                <p className={readOnlyClass}>{customer.name || "-"}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Phone Number *</label>
              {editing ? (
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-gray-100 border border-r-0 border-gray-300 rounded-l-md text-gray-500 text-sm">+91</span>
                  <input type="tel" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`${inputClass} rounded-l-none`} required />
                </div>
              ) : (
                <p className={readOnlyClass}>{customer.phone ? `+91 ${customer.phone}` : "-"}</p>
              )}
            </div>
          </div>

          <div>
            <label className={labelClass}>Email</label>
            <p className={`${readOnlyClass} bg-gray-100`}>{customer.email}</p>
            {editing && <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>}
          </div>

          <div>
            <label className={labelClass}>Address Line 1 *</label>
            {editing ? (
              <input type="text" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} placeholder="House/Flat No., Building, Street" className={inputClass} required />
            ) : (
              <p className={readOnlyClass}>{customer.addressLine1 || "-"}</p>
            )}
          </div>

          <div>
            <label className={labelClass}>Address Line 2</label>
            {editing ? (
              <input type="text" value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} placeholder="Landmark, Area (optional)" className={inputClass} />
            ) : (
              <p className={readOnlyClass}>{customer.addressLine2 || "-"}</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>City *</label>
              {editing ? (
                <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputClass} required />
              ) : (
                <p className={readOnlyClass}>{customer.city || "-"}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>State *</label>
              {editing ? (
                <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputClass} required>
                  <option value="">Select</option>
                  {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              ) : (
                <p className={readOnlyClass}>{customer.state || "-"}</p>
              )}
            </div>
            <div>
              <label className={labelClass}>Pincode *</label>
              {editing ? (
                <input type="text" maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className={inputClass} required />
              ) : (
                <p className={readOnlyClass}>{customer.pincode || "-"}</p>
              )}
            </div>
          </div>

          {editing && (
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 bg-burgundy text-white rounded-md font-bold text-sm tracking-wide hover:bg-burgundy-dark transition-colors disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md font-medium text-sm hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Quick links */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        <Link
          href="/my-orders"
          className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:border-burgundy/30 transition-colors group"
        >
          <svg className="w-6 h-6 text-burgundy/50 group-hover:text-burgundy mb-2 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <p className="font-medium text-gray-800 text-sm">My Orders</p>
          <p className="text-xs text-gray-500">View order history</p>
        </Link>
        <button
          onClick={logout}
          className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:border-red-200 transition-colors group text-left"
        >
          <svg className="w-6 h-6 text-red-300 group-hover:text-red-500 mb-2 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <p className="font-medium text-gray-800 text-sm">Sign Out</p>
          <p className="text-xs text-gray-500">Log out of your account</p>
        </button>
      </div>
    </div>
  );
}
