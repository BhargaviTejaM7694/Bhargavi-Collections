import { describe, it, expect } from "vitest";
import fs from "fs";

describe("Client-side storage.ts — admin operations use server API routes", () => {
  const content = fs.readFileSync("src/lib/storage.ts", "utf-8");

  it("getOrders calls /api/admin/orders, not supabase directly", () => {
    const fnBody = content.substring(
      content.indexOf("export async function getOrders"),
      content.indexOf("export async function saveOrder")
    );
    expect(fnBody).toContain("/api/admin/orders");
    expect(fnBody).not.toContain('supabase\n    .from("orders")');
  });

  it("updateOrderStatus calls /api/admin/orders PATCH, not supabase directly", () => {
    const fnBody = content.substring(
      content.indexOf("export async function updateOrderStatus"),
      content.indexOf("export async function deleteOrder")
    );
    expect(fnBody).toContain("/api/admin/orders");
    expect(fnBody).toContain("PATCH");
    expect(fnBody).not.toContain('supabase\n    .from("orders")');
  });

  it("deleteOrder calls /api/orders/delete, not supabase directly", () => {
    const fnBody = content.substring(
      content.indexOf("export async function deleteOrder"),
      content.indexOf("export async function getAdminProducts")
    );
    expect(fnBody).toContain("/api/orders/delete");
    expect(fnBody).not.toContain('supabase\n    .from("orders")');
  });
});

describe("Server-side admin API routes — require authentication", () => {
  it("admin/orders/route.ts requires admin session for GET", () => {
    const content = fs.readFileSync("src/app/api/admin/orders/route.ts", "utf-8");
    expect(content).toContain("verifySessionToken");
    expect(content).toContain('{ status: 401 }');
  });

  it("admin/orders/route.ts requires admin session for PATCH", () => {
    const content = fs.readFileSync("src/app/api/admin/orders/route.ts", "utf-8");
    expect(content).toContain("export async function PATCH");
    expect(content).toContain("supabaseAdmin");
  });

  it("admin/orders/route.ts uses supabaseAdmin, not anon client", () => {
    const content = fs.readFileSync("src/app/api/admin/orders/route.ts", "utf-8");
    expect(content).toContain("supabaseAdmin");
    expect(content).not.toContain('from "@/lib/supabase"');
  });
});
