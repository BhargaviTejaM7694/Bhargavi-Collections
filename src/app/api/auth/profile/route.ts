import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { verifyCustomerSessionToken } from "@/lib/customer-session";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("customer_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const customerId = verifyCustomerSessionToken(token);
  if (!customerId) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  try {
    const { name, phone, addressLine1, addressLine2, city, state, pincode } = await request.json();

    const updateData: Record<string, string> = { updated_at: new Date().toISOString() };
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (addressLine1 !== undefined) updateData.address_line1 = addressLine1;
    if (addressLine2 !== undefined) updateData.address_line2 = addressLine2;
    if (city !== undefined) updateData.city = city;
    if (state !== undefined) updateData.state = state;
    if (pincode !== undefined) updateData.pincode = pincode;

    const { data: customer, error } = await supabaseAdmin
      .from("customers")
      .update(updateData)
      .eq("id", customerId)
      .select()
      .single();

    if (error) {
      console.error("Profile update error:", error);
      return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        email: customer.email,
        name: customer.name,
        phone: customer.phone,
        addressLine1: customer.address_line1,
        addressLine2: customer.address_line2,
        city: customer.city,
        state: customer.state,
        pincode: customer.pincode,
      },
    });
  } catch (err) {
    console.error("Profile error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update profile" },
      { status: 500 }
    );
  }
}
