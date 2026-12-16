import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { verifyCustomerSession } from "@/lib/verify-session";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("customer_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const customerId = await verifyCustomerSession(token);
  if (!customerId) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  const { data: customer } = await supabaseAdmin
    .from("customers")
    .select("phone")
    .eq("id", customerId)
    .single();

  if (!customer?.phone) {
    return NextResponse.json({ orders: [] });
  }

  const phone = customer.phone.replace(/\D/g, "").replace(/^(91|0)/, "");

  if (!/^\d{10}$/.test(phone)) {
    return NextResponse.json({ orders: [] });
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("id, customer_name, items, total_amount, status, created_at")
    .or(`customer_phone.eq.${phone},customer_phone.eq.+91${phone},customer_phone.eq.91${phone}`)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Order lookup error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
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
