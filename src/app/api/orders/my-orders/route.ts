import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { verifyCustomerSession } from "@/lib/verify-session";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("customer_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const customerId = await verifyCustomerSession(token);
  if (!customerId) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  const { data: customer } = await supabaseAdmin
    .from("customers")
    .select("email, phone")
    .eq("id", customerId)
    .single();

  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const email = customer.email ? customer.email.replace(/[,()]/g, "").trim() : "";
  const rawPhone = customer.phone ? customer.phone.replace(/\D/g, "").replace(/^(91|0)/, "") : "";

  if (!email && !rawPhone) {
    return NextResponse.json({ orders: [] });
  }

  const conditions: string[] = [];
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    conditions.push(`customer_email.eq.${email}`);
  }
  if (rawPhone && /^\d{10}$/.test(rawPhone)) {
    conditions.push(`customer_phone.eq.${rawPhone}`);
    conditions.push(`customer_phone.eq.+91${rawPhone}`);
    conditions.push(`customer_phone.eq.91${rawPhone}`);
  }

  if (conditions.length === 0) {
    return NextResponse.json({ orders: [] });
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("id, customer_name, items, total_amount, status, created_at, customer_phone, customer_email")
    .or(conditions.join(","))
    .order("created_at", { ascending: false });

  if (error) {
    console.error("My orders lookup error:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }

  const orders = (data || []).map((row) => ({
    id: row.id,
    customerName: row.customer_name,
    items: row.items,
    totalAmount: Number(row.total_amount),
    status: row.status,
    createdAt: row.created_at,
  }));

  return NextResponse.json({ orders });
}
