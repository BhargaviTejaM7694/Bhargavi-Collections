import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { createCustomerSessionToken } from "@/lib/customer-session";

const otpAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_OTP_ATTEMPTS = 5;
const OTP_WINDOW_MS = 15 * 60 * 1000;

function isOtpRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = otpAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    otpAttempts.set(key, { count: 1, resetAt: now + OTP_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > MAX_OTP_ATTEMPTS;
}

export async function POST(request: NextRequest) {
  try {
    const { email, otp } = await request.json();
    if (!email || !otp) {
      return NextResponse.json({ error: "Email and OTP are required" }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase();

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const rateLimitKey = `${normalizedEmail}:${ip}`;
    if (isOtpRateLimited(rateLimitKey)) {
      return NextResponse.json(
        { error: "Too many verification attempts. Please try again later." },
        { status: 429 }
      );
    }

    // Find valid OTP
    const { data: otpRecords, error: otpError } = await supabaseAdmin
      .from("customer_otps")
      .select("*")
      .eq("email", normalizedEmail)
      .eq("otp", otp)
      .eq("used", false)
      .gte("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1);

    if (otpError || !otpRecords?.length) {
      return NextResponse.json({ error: "Invalid or expired code" }, { status: 401 });
    }

    // Mark OTP as used
    await supabaseAdmin
      .from("customer_otps")
      .update({ used: true })
      .eq("id", otpRecords[0].id);

    // Find or create customer
    let { data: customer } = await supabaseAdmin
      .from("customers")
      .select("*")
      .eq("email", normalizedEmail)
      .single();

    if (!customer) {
      const { data: newCustomer, error: createError } = await supabaseAdmin
        .from("customers")
        .insert({ email: normalizedEmail })
        .select()
        .single();

      if (createError) {
        console.error("Create customer error:", createError);
        return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
      }
      customer = newCustomer;
    }

    const needsProfile = !customer.name || !customer.phone;

    // Create session token
    const token = createCustomerSessionToken(customer.id);

    const response = NextResponse.json({
      success: true,
      needsProfile,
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

    response.cookies.set("customer_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("Verify OTP error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed" },
      { status: 500 }
    );
  }
}
