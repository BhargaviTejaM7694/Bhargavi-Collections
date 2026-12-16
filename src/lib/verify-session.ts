import { verifySessionToken } from "@/lib/session";
import { verifyCustomerSessionToken } from "@/lib/customer-session";
import { isSessionRevoked } from "@/lib/session-revocation";

export async function verifyAdminSession(token: string): Promise<boolean> {
  if (!verifySessionToken(token)) return false;
  return !(await isSessionRevoked(token));
}

export async function verifyCustomerSession(token: string): Promise<string | null> {
  const customerId = verifyCustomerSessionToken(token);
  if (!customerId) return null;
  if (await isSessionRevoked(token)) return null;
  return customerId;
}
