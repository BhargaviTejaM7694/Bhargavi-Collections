import { describe, it, expect } from "vitest";
import fs from "fs";

describe("Admin login — bcrypt password hashing", () => {
  it("login route imports bcrypt", () => {
    const content = fs.readFileSync("src/app/api/admin/login/route.ts", "utf-8");
    expect(content).toContain('import bcrypt from "bcryptjs"');
  });

  it("login route uses ADMIN_PASSWORD_HASH, not ADMIN_PASSWORD", () => {
    const content = fs.readFileSync("src/app/api/admin/login/route.ts", "utf-8");
    expect(content).toContain("ADMIN_PASSWORD_HASH");
    expect(content).not.toMatch(/process\.env\.ADMIN_PASSWORD[^_]/);
  });

  it("login route uses bcrypt.compareSync, not === for password", () => {
    const content = fs.readFileSync("src/app/api/admin/login/route.ts", "utf-8");
    expect(content).toContain("bcrypt.compareSync(password, adminPasswordHash)");
    expect(content).not.toContain("password === adminPassword");
  });

  it(".env.local.example references ADMIN_PASSWORD_HASH not ADMIN_PASSWORD", () => {
    const content = fs.readFileSync(".env.local.example", "utf-8");
    expect(content).toContain("ADMIN_PASSWORD_HASH");
    expect(content).not.toMatch(/^ADMIN_PASSWORD=/m);
  });
});
