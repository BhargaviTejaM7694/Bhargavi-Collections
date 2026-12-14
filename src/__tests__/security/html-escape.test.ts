import { describe, it, expect } from "vitest";
import { escapeHtml } from "@/lib/html-escape";
import fs from "fs";

describe("escapeHtml", () => {
  it("escapes < and > to prevent tag injection", () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
  });

  it("escapes & to prevent entity injection", () => {
    expect(escapeHtml("Tom & Jerry")).toBe("Tom &amp; Jerry");
  });

  it("escapes quotes", () => {
    expect(escapeHtml('"hello\' world"')).toBe("&quot;hello&#39; world&quot;");
  });

  it("leaves normal text unchanged", () => {
    expect(escapeHtml("John Doe")).toBe("John Doe");
  });
});

describe("Email templates use escapeHtml for user inputs", () => {
  it("orders/route.ts imports and uses escapeHtml", () => {
    const content = fs.readFileSync("src/app/api/orders/route.ts", "utf-8");
    expect(content).toContain('import { escapeHtml } from "@/lib/html-escape"');
    expect(content).toContain("escapeHtml(customerName)");
    expect(content).toContain("escapeHtml(customerEmail)");
    expect(content).toContain("escapeHtml(item.name)");
  });

  it("contact/route.ts imports and uses escapeHtml", () => {
    const content = fs.readFileSync("src/app/api/contact/route.ts", "utf-8");
    expect(content).toContain('import { escapeHtml } from "@/lib/html-escape"');
    expect(content).toContain("escapeHtml(name)");
    expect(content).toContain("escapeHtml(message)");
  });

  it("orders/status/route.ts imports and uses escapeHtml", () => {
    const content = fs.readFileSync("src/app/api/orders/status/route.ts", "utf-8");
    expect(content).toContain('import { escapeHtml } from "@/lib/html-escape"');
    expect(content).toContain("escapeHtml(customerName)");
    expect(content).toContain("escapeHtml(item.name)");
  });

  it("orders/route.ts does NOT use raw customerName in HTML templates", () => {
    const content = fs.readFileSync("src/app/api/orders/route.ts", "utf-8");
    // After the escapeHtml declarations, the HTML templates should use safeName not customerName
    const htmlSection = content.substring(content.indexOf("const htmlBody"));
    expect(htmlSection).not.toMatch(/\$\{customerName\}/);
    expect(htmlSection).not.toMatch(/\$\{customerEmail\}/);
  });
});
