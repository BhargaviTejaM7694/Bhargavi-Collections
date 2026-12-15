import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { verifyCustomerSessionToken } from "@/lib/customer-session";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("customer_session")?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false });
  }

  const customerId = verifyCustomerSessionToken(token);
  if (!customerId) {
    return NextResponse.json({ authenticated: false });
  }

  const { data: customer } = await supabaseAdmin
    .from("customers")
    .select("*")
    .eq("id", customerId)
    .single();

  if (!customer) {
    return NextResponse.json({ authenticated: false });
  }

  return NextResponse.json({
    authenticated: true,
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
}
