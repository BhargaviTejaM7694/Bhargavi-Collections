"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useCustomerAuth } from "@/context/CustomerAuthContext";

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

interface OrderResult {
  id: string;
  customerName: string;
  items: OrderItem[];
  totalAmount: number;
  status: "ordered" | "processing" | "shipped" | "delivered";
  createdAt: string;
}

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  ordered: { label: "Ordered", color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200", icon: "📋" },
  processing: { label: "Processing", color: "text-blue-700", bg: "bg-blue-50 border-blue-200", icon: "⚙️" },
  shipped: { label: "Shipped", color: "text-purple-700", bg: "bg-purple-50 border-purple-200", icon: "🚚" },
  delivered: { label: "Delivered", color: "text-green-700", bg: "bg-green-50 border-green-200", icon: "✅" },
};

export default function MyOrdersPage() {
  const { customer, loading: authLoading } = useCustomerAuth();
  const [orders, setOrders] = useState<OrderResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!customer) {
      setLoading(false);
      return;
    }

    fetch("/api/orders/my-orders")
      .then((res) => res.json())
      .then((data) => {
        if (data.orders) setOrders(data.orders);
        else setError(data.error || "Failed to load orders");
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, [authLoading, customer]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (authLoading || loading) {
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
          <h2 className="font-heading text-2xl text-burgundy-dark mb-2">Sign in to view your orders</h2>
          <p className="text-gray-500 text-sm mb-6">
            Sign in with your email to see your order history and track deliveries.
          </p>
          <Link
            href={`/auth?redirect=${encodeURIComponent("/my-orders")}`}
            className="inline-block px-6 py-3 bg-burgundy text-white rounded-lg font-medium hover:bg-burgundy-dark transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link href="/" className="hover:text-burgundy transition-colors">Home</Link>
        <span>/</span>
        <span className="text-gray-800 font-medium">My Orders</span>
      </nav>

      <h1 className="section-title">My Orders</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-6">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="text-center py-16 bg-cream rounded-xl">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <h3 className="font-heading text-xl text-gray-700 mb-2">No orders yet</h3>
          <p className="text-gray-500 text-sm mb-4">
            You haven&apos;t placed any orders. Start shopping to see your orders here.
          </p>
          <Link href="/" className="inline-block px-6 py-3 bg-burgundy text-white rounded-lg font-medium hover:bg-burgundy-dark transition-colors">
            Browse Collections
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-gray-600 text-sm">
            You have <strong>{orders.length}</strong> order{orders.length > 1 ? "s" : ""}
          </p>

          {orders.map((order) => {
            const status = statusConfig[order.status] || statusConfig.ordered;
            return (
              <div key={order.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Order ID</p>
                    <p className="font-mono font-semibold text-gray-800 text-sm">{order.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400 mb-0.5">Placed on</p>
                    <p className="text-sm text-gray-700">{formatDate(order.createdAt)}</p>
                  </div>
                </div>

                <div className="px-5 py-3">
                  <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium ${status.bg} ${status.color}`}>
                    <span>{status.icon}</span>
                    {status.label}
                  </div>
                </div>

                {/* Status timeline */}
                <div className="px-5 pb-3">
                  <div className="flex items-center gap-1">
                    {["ordered", "processing", "shipped", "delivered"].map((step, i) => {
                      const stepOrder = ["ordered", "processing", "shipped", "delivered"];
                      const currentIdx = stepOrder.indexOf(order.status);
                      const active = i <= currentIdx;
                      return (
                        <div key={step} className="flex items-center flex-1">
                          <div className={`w-3 h-3 rounded-full flex-shrink-0 ${active ? "bg-burgundy" : "bg-gray-200"}`} />
                          {i < 3 && (
                            <div className={`flex-1 h-1 ${i < currentIdx ? "bg-burgundy" : "bg-gray-200"}`} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between mt-1">
                    {["Ordered", "Processing", "Shipped", "Delivered"].map((label) => (
                      <span key={label} className="text-[10px] text-gray-400">{label}</span>
                    ))}
                  </div>
                </div>

                {/* Items */}
                <div className="px-5 py-3 border-t border-gray-100">
                  <div className="space-y-2">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex items-center gap-3 text-sm">
                        {item.image && (
                          <img src={item.image} alt={item.name} className="w-10 h-10 rounded-md object-cover border border-gray-200" />
                        )}
                        <span className="text-gray-700 flex-1">
                          {item.name}
                          {item.quantity > 1 && <span className="text-gray-400 ml-1">x{item.quantity}</span>}
                        </span>
                        <span className="text-gray-600 font-medium">
                          ₹{(item.price * (item.quantity || 1)).toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="px-5 py-3 bg-cream/50 border-t border-gray-100 flex justify-between items-center">
                  <span className="font-medium text-gray-800">Total</span>
                  <span className="font-bold text-burgundy text-lg">₹{order.totalAmount.toLocaleString("en-IN")}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
