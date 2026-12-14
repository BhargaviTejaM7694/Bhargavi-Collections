import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/supabase-server", () => ({
  supabaseAdmin: {
    from: () => ({
      delete: () => ({
        eq: () => Promise.resolve({ error: null }),
      }),
    }),
  },
}));

vi.mock("@/lib/session", () => ({
  verifySessionToken: (token: string) => token === "valid-admin-token",
}));

import { POST } from "@/app/api/orders/delete/route";

function makeRequest(body: object, cookie?: string) {
  const req = new NextRequest("http://localhost/api/orders/delete", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
  if (cookie) {
    req.cookies.set("admin_session", cookie);
  }
  return req;
}

describe("POST /api/orders/delete — authentication", () => {
  it("rejects requests with no session cookie (401)", async () => {
    const res = await POST(makeRequest({ orderId: "test-123" }));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("rejects requests with invalid session cookie (401)", async () => {
    const res = await POST(makeRequest({ orderId: "test-123" }, "bad-token"));
    expect(res.status).toBe(401);
  });

  it("allows requests with valid admin session", async () => {
    const res = await POST(makeRequest({ orderId: "test-123" }, "valid-admin-token"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });
});
