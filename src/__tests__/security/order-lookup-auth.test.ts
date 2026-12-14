import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/supabase-server", () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({ data: { phone: "9876543210" } }),
        }),
        or: () => ({
          order: () => Promise.resolve({ data: [], error: null }),
        }),
      }),
    }),
  },
}));

vi.mock("@/lib/customer-session", () => ({
  verifyCustomerSessionToken: (token: string) => (token === "valid-token" ? "cust-1" : null),
}));

import { POST } from "@/app/api/orders/lookup/route";

function makeRequest(cookie?: string) {
  const req = new NextRequest("http://localhost/api/orders/lookup", {
    method: "POST",
    body: JSON.stringify({ phone: "9876543210" }),
    headers: { "Content-Type": "application/json" },
  });
  if (cookie) {
    req.cookies.set("customer_session", cookie);
  }
  return req;
}

describe("POST /api/orders/lookup — authentication required", () => {
  it("rejects unauthenticated requests (401)", async () => {
    const res = await POST(makeRequest());
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Authentication required");
  });

  it("rejects invalid session tokens (401)", async () => {
    const res = await POST(makeRequest("bad-token"));
    expect(res.status).toBe(401);
  });

  it("allows authenticated customer to look up orders", async () => {
    const res = await POST(makeRequest("valid-token"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("orders");
  });

  it("does NOT accept phone number from request body (uses session instead)", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("src/app/api/orders/lookup/route.ts", "utf-8");
    // Should NOT parse phone from request body
    expect(content).not.toContain("body.phone");
  });
});
