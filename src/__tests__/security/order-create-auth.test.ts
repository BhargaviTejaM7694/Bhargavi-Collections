import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/supabase", () => ({
  supabase: {
    storage: { from: () => ({ upload: () => Promise.resolve({ error: null }), getPublicUrl: () => ({ data: { publicUrl: "http://test.com/img.jpg" } }) }) },
  },
}));

vi.mock("@/lib/composio-email", () => ({ sendEmail: vi.fn().mockResolvedValue({}) }));
vi.mock("@/lib/whatsapp", () => ({ sendOrderConfirmation: vi.fn().mockResolvedValue({ success: true }) }));

vi.mock("@/lib/customer-session", () => ({
  verifyCustomerSessionToken: (token: string) => (token === "valid-customer-token" ? "cust-1" : null),
}));

import { POST } from "@/app/api/orders/route";

function makeRequest(cookie?: string) {
  const form = new FormData();
  form.append("customerName", "Test");
  form.append("customerEmail", "test@test.com");
  form.append("customerPhone", "9876543210");
  form.append("addressLine1", "123 St");
  form.append("addressLine2", "");
  form.append("city", "Hyd");
  form.append("state", "Telangana");
  form.append("pincode", "500001");
  form.append("items", JSON.stringify([{ id: "1", name: "Ring", price: 100, quantity: 1 }]));
  form.append("totalAmount", "100");
  form.append("siteUrl", "http://localhost");

  const req = new NextRequest("http://localhost/api/orders", {
    method: "POST",
    body: form,
  });
  if (cookie) {
    req.cookies.set("customer_session", cookie);
  }
  return req;
}

describe("POST /api/orders — authentication", () => {
  it("rejects unauthenticated order submissions (401)", async () => {
    const res = await POST(makeRequest());
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Authentication required");
  });

  it("rejects invalid session tokens (401)", async () => {
    const res = await POST(makeRequest("bad-token"));
    expect(res.status).toBe(401);
  });

  it("allows authenticated customer to place order", async () => {
    const res = await POST(makeRequest("valid-customer-token"));
    expect(res.status).toBe(200);
  });
});
