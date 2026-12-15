import { describe, it, expect } from "vitest";
import fs from "fs";

const orderRoute = fs.readFileSync("src/app/api/orders/route.ts", "utf-8");
const sendOtpRoute = fs.readFileSync("src/app/api/auth/send-otp/route.ts", "utf-8");
const verifyOtpRoute = fs.readFileSync("src/app/api/auth/verify-otp/route.ts", "utf-8");
const contactRoute = fs.readFileSync("src/app/api/contact/route.ts", "utf-8");
const uploadRoute = fs.readFileSync("src/app/api/admin/upload/route.ts", "utf-8");
const authCheckRoute = fs.readFileSync("src/app/api/auth/check/route.ts", "utf-8");
const authProfileRoute = fs.readFileSync("src/app/api/auth/profile/route.ts", "utf-8");
const nextConfig = fs.readFileSync("next.config.mjs", "utf-8");

describe("Critical #1 — Safe JSON.parse on order items", () => {
  it("wraps JSON.parse in try/catch", () => {
    const jsonParseIndex = orderRoute.indexOf("JSON.parse");
    expect(jsonParseIndex).toBeGreaterThan(-1);
    const before = orderRoute.slice(Math.max(0, jsonParseIndex - 200), jsonParseIndex);
    expect(before).toContain("try");
  });

  it("returns 400 for invalid items data", () => {
    expect(orderRoute).toContain('"Invalid items data"');
  });

  it("validates items is a non-empty array", () => {
    expect(orderRoute).toContain("!Array.isArray(items)");
    expect(orderRoute).toContain("items.length === 0");
  });

  it("validates each item has required fields", () => {
    expect(orderRoute).toContain("!item.name");
    expect(orderRoute).toContain('typeof item.price !== "number"');
  });
});

describe("Critical #2 — Input validation on order fields", () => {
  it("enforces max length on customerName", () => {
    expect(orderRoute).toMatch(/customerName.*\.slice\(0,\s*200\)/);
  });

  it("strips non-digits from customerPhone", () => {
    expect(orderRoute).toMatch(/customerPhone.*\.replace\(\/\\D\/g/);
  });

  it("requires all mandatory fields", () => {
    expect(orderRoute).toContain("!customerName || !customerPhone || !addressLine1 || !city || !state || !pincode");
  });

  it("validates phone number length", () => {
    expect(orderRoute).toContain("customerPhone.length < 10");
  });

  it("validates totalAmount is a number", () => {
    expect(orderRoute).toContain('isNaN(Number(totalAmount))');
  });
});

describe("Critical #3 — Rate limiting on OTP send", () => {
  it("has per-email rate limiting", () => {
    expect(sendOtpRoute).toContain("MAX_OTP_SENDS_PER_EMAIL");
    expect(sendOtpRoute).toMatch(/isOtpSendRateLimited\(`email:/);
  });

  it("has per-IP rate limiting", () => {
    expect(sendOtpRoute).toContain("MAX_OTP_SENDS_PER_IP");
    expect(sendOtpRoute).toMatch(/isOtpSendRateLimited\(`ip:/);
  });

  it("returns 429 when rate limited", () => {
    expect(sendOtpRoute).toContain("status: 429");
  });
});

describe("Critical #4 — Rate limiting on contact form", () => {
  it("has per-IP rate limiting", () => {
    expect(contactRoute).toContain("isContactRateLimited");
    expect(contactRoute).toContain("MAX_CONTACT_PER_IP");
  });

  it("returns 429 when rate limited", () => {
    expect(contactRoute).toContain("status: 429");
  });

  it("limits to 3 submissions per hour", () => {
    expect(contactRoute).toContain("MAX_CONTACT_PER_IP = 3");
    expect(contactRoute).toContain("60 * 60 * 1000");
  });
});

describe("High #5-6 — Image compression and MIME validation on uploads", () => {
  it("order route validates MIME type of payment screenshot", () => {
    expect(orderRoute).toContain('allowedMimes.includes(contentType)');
    expect(orderRoute).toContain('"Only image files are allowed"');
  });

  it("order route compresses images before upload", () => {
    expect(orderRoute).toContain("compressImage");
    expect(orderRoute).toContain("compressed.buffer");
    expect(orderRoute).toContain("compressed.contentType");
  });

  it("admin upload route validates MIME type", () => {
    expect(uploadRoute).toContain("allowedMimes");
    expect(uploadRoute).toContain('"Only image files are allowed"');
  });

  it("admin upload route compresses images before upload", () => {
    expect(uploadRoute).toContain("compressImage");
    expect(uploadRoute).toContain("compressed.buffer");
    expect(uploadRoute).toContain("compressed.contentType");
  });
});

describe("High #7 — Server routes use supabaseAdmin, not anon client", () => {
  it("orders route uses supabaseAdmin", () => {
    expect(orderRoute).toContain('from "@/lib/supabase-server"');
    expect(orderRoute).not.toContain('from "@/lib/supabase"');
  });

  it("send-otp route uses supabaseAdmin", () => {
    expect(sendOtpRoute).toContain('from "@/lib/supabase-server"');
    expect(sendOtpRoute).not.toContain('from "@/lib/supabase"');
  });

  it("verify-otp route uses supabaseAdmin", () => {
    expect(verifyOtpRoute).toContain('from "@/lib/supabase-server"');
    expect(verifyOtpRoute).not.toContain('from "@/lib/supabase"');
  });

  it("auth check route uses supabaseAdmin", () => {
    expect(authCheckRoute).toContain('from "@/lib/supabase-server"');
    expect(authCheckRoute).not.toContain('from "@/lib/supabase"');
  });

  it("auth profile route uses supabaseAdmin", () => {
    expect(authProfileRoute).toContain('from "@/lib/supabase-server"');
    expect(authProfileRoute).not.toContain('from "@/lib/supabase"');
  });
});

describe("High #8 — Server-side order ID generation", () => {
  it("does NOT read orderId from form data", () => {
    expect(orderRoute).not.toMatch(/formData\.get\(["']orderId["']\)/);
  });

  it("generates order ID server-side with crypto", () => {
    expect(orderRoute).toMatch(/orderId\s*=\s*`ORD-\$\{Date\.now\(\)\}-\$\{crypto\.randomUUID\(\)/);
  });
});

describe("High #9 — Content-Security-Policy header", () => {
  it("sets CSP header in next.config", () => {
    expect(nextConfig).toContain("Content-Security-Policy");
  });

  it("sets default-src to self", () => {
    expect(nextConfig).toContain("default-src 'self'");
  });

  it("restricts frame-ancestors", () => {
    expect(nextConfig).toContain("frame-ancestors 'none'");
  });

  it("allows only known image sources", () => {
    expect(nextConfig).toContain("img-src 'self'");
    expect(nextConfig).toContain("zkofdelrdmdbqccwydwy.supabase.co");
  });
});

describe("High #10 — Escaped screenshotUrl in email HTML", () => {
  it("escapes screenshotUrl before using in HTML", () => {
    expect(orderRoute).toContain("escapeHtml(screenshotUrl)");
  });

  it("uses safeScreenshotUrl in href attributes", () => {
    expect(orderRoute).toContain("safeScreenshotUrl");
    expect(orderRoute).toMatch(/href="\$\{safeScreenshotUrl\}"/);
  });
});
