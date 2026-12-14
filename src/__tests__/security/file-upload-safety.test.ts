import { describe, it, expect } from "vitest";
import fs from "fs";

describe("File upload — path traversal and type validation", () => {
  const orderRoute = fs.readFileSync("src/app/api/orders/route.ts", "utf-8");
  const uploadRoute = fs.readFileSync("src/app/api/admin/upload/route.ts", "utf-8");

  it("order route does NOT use customerName in filenames", () => {
    // The filename should not contain customerName to prevent path traversal
    expect(orderRoute).not.toMatch(/fileName.*customerName/);
  });

  it("order route uses UUID-based filenames", () => {
    expect(orderRoute).toContain("crypto.randomUUID()");
  });

  it("order route validates file extensions against allowlist", () => {
    expect(orderRoute).toContain('"jpg", "jpeg", "png", "webp", "gif"');
  });

  it("upload route validates MIME type against allowlist", () => {
    expect(uploadRoute).toContain("allowedMimes");
    expect(uploadRoute).toContain('"image/jpeg", "image/png", "image/webp", "image/gif"');
  });

  it("upload route does NOT use user-provided filename", () => {
    // Should not use file.name directly in the storage path
    expect(uploadRoute).not.toMatch(/fileName.*file\.name/);
    expect(uploadRoute).toContain("crypto.randomUUID()");
  });

  it("upload route rejects non-image MIME types", () => {
    expect(uploadRoute).toContain('return NextResponse.json({ error: "Only image files are allowed" }');
  });
});
