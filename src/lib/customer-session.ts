import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const SECRET = process.env.SESSION_SECRET || "";
if (!SECRET && typeof window === "undefined") {
  console.warn("SECURITY: SESSION_SECRET env var is not set. Customer session tokens will not work.");
}

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("hex");
}

export function createCustomerSessionToken(customerId: string): string {
  const encoded = Buffer.from(customerId).toString("base64url");
  const rand = randomBytes(16).toString("hex");
  const expires = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
  const data = `${encoded}.${rand}.${expires}`;
  const sig = sign(data);
  return `${data}.${sig}`;
}

export function verifyCustomerSessionToken(token: string): string | null {
  if (!SECRET) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;

  const [encoded, rand, expiresStr, providedSig] = parts;
  const expires = Number(expiresStr);
  if (isNaN(expires) || Date.now() > expires) return null;

  const expectedSig = sign(`${encoded}.${rand}.${expiresStr}`);
  try {
    const valid = timingSafeEqual(
      Buffer.from(providedSig, "hex"),
      Buffer.from(expectedSig, "hex")
    );
    if (!valid) return null;
    return Buffer.from(encoded, "base64url").toString();
  } catch {
    return null;
  }
}
