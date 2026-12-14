import { describe, it, expect } from "vitest";
import fs from "fs";

describe("OTP security", () => {
  it("verify-otp has rate limiting", () => {
    const content = fs.readFileSync("src/app/api/auth/verify-otp/route.ts", "utf-8");
    expect(content).toContain("isOtpRateLimited");
    expect(content).toContain("MAX_OTP_ATTEMPTS");
    expect(content).toContain("429");
  });

  it("send-otp uses crypto.randomInt instead of Math.random", () => {
    const content = fs.readFileSync("src/app/api/auth/send-otp/route.ts", "utf-8");
    expect(content).toContain("randomInt");
    expect(content).not.toContain("Math.random");
  });
});
