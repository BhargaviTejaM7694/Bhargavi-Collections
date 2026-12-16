import { supabaseAdmin } from "@/lib/supabase-server";

export async function logAdminAction(
  action: string,
  details: Record<string, unknown>,
  ip: string
): Promise<void> {
  try {
    await supabaseAdmin.from("audit_logs").insert({
      action,
      details,
      ip_address: ip,
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Audit log failed:", err);
  }
}
