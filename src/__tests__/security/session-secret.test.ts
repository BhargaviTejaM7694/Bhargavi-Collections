import { describe, it, expect, vi, beforeEach } from "vitest";

describe("Session secret — no fallback to ADMIN_PASSWORD", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("session.ts does not read ADMIN_PASSWORD", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("src/lib/session.ts", "utf-8");
    expect(content).not.toContain("ADMIN_PASSWORD");
  });

  it("customer-session.ts does not read ADMIN_PASSWORD", async () => {
    const fs = await import("fs");
    const content = fs.readFileSync("src/lib/customer-session.ts", "utf-8");
    expect(content).not.toContain("ADMIN_PASSWORD");
  });

  it("verifySessionToken returns false when SECRET is empty", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    vi.stubEnv("ADMIN_PASSWORD", "password123");
    const { verifySessionToken } = await import("@/lib/session");
    expect(verifySessionToken("anything.123.abc")).toBe(false);
    vi.unstubAllEnvs();
  });
});
