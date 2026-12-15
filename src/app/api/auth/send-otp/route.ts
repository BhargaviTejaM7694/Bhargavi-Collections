import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { sendEmail } from "@/lib/composio-email";
import { randomInt } from "crypto";

const otpSendAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_OTP_SENDS_PER_EMAIL = 3;
const MAX_OTP_SENDS_PER_IP = 10;
const OTP_SEND_WINDOW_MS = 15 * 60 * 1000;

function isOtpSendRateLimited(key: string, maxAttempts: number): boolean {
  const now = Date.now();
  const entry = otpSendAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    otpSendAttempts.set(key, { count: 1, resetAt: now + OTP_SEND_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > maxAttempts;
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    if (isOtpSendRateLimited(`ip:${ip}`, MAX_OTP_SENDS_PER_IP)) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const { email } = await request.json();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    if (isOtpSendRateLimited(`email:${email.toLowerCase()}`, MAX_OTP_SENDS_PER_EMAIL)) {
      return NextResponse.json(
        { error: "Too many OTP requests for this email. Please try again later." },
        { status: 429 }
      );
    }

    if (!process.env.COMPOSIO_API_KEY || !process.env.COMPOSIO_USER_ID) {
      return NextResponse.json({ error: "Email service not configured" }, { status: 500 });
    }

    const otp = randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 min

    // Cleanup: delete all expired/used OTPs (keeps table small)
    await supabaseAdmin
      .from("customer_otps")
      .delete()
      .or("used.eq.true,expires_at.lt." + new Date().toISOString());

    // Mark any existing unused OTPs for this email as used
    await supabaseAdmin
      .from("customer_otps")
      .update({ used: true })
      .eq("email", email.toLowerCase())
      .eq("used", false);

    // Insert new OTP
    const { error: insertError } = await supabaseAdmin
      .from("customer_otps")
      .insert({ email: email.toLowerCase(), otp, expires_at: expiresAt });

    if (insertError) {
      console.error("OTP insert error:", insertError);
      return NextResponse.json({ error: "Failed to generate OTP" }, { status: 500 });
    }

    // Send OTP email
    await sendEmail({
      to: email,
      subject: "Your Verification Code — BhargaviTeja Collections",
      htmlBody: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #fff;">
          <div style="text-align: center; margin-bottom: 32px;">
            <h1 style="color: #7B1A2C; font-size: 24px; margin: 0 0 8px;">BhargaviTeja Collections</h1>
            <p style="color: #666; font-size: 14px; margin: 0;">Your verification code</p>
          </div>
          <div style="background: linear-gradient(135deg, #FFF8F0, #F5E6D0); border-radius: 12px; padding: 32px; text-align: center; margin-bottom: 24px;">
            <p style="color: #555; font-size: 14px; margin: 0 0 16px;">Enter this code to sign in:</p>
            <div style="font-size: 36px; font-weight: bold; color: #7B1A2C; letter-spacing: 8px; font-family: monospace;">${otp}</div>
            <p style="color: #999; font-size: 12px; margin: 16px 0 0;">This code expires in 10 minutes</p>
          </div>
          <p style="color: #999; font-size: 12px; text-align: center;">If you didn't request this code, please ignore this email.</p>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Send OTP error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send OTP" },
      { status: 500 }
    );
  }
}
