import { supabaseAdmin } from "@/lib/supabase-server";

export async function revokeSession(token: string): Promise<void> {
  const sig = token.split(".").pop();
  if (!sig) return;

  try {
    await supabaseAdmin.from("revoked_sessions").insert({
      token_sig: sig,
      revoked_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Session revocation failed:", err);
  }
}

export async function isSessionRevoked(token: string): Promise<boolean> {
  const sig = token.split(".").pop();
  if (!sig) return true;

  try {
    const { data } = await supabaseAdmin
      .from("revoked_sessions")
      .select("token_sig")
      .eq("token_sig", sig)
      .limit(1);

    return (data?.length || 0) > 0;
  } catch {
    return false;
  }
}

export async function cleanupExpiredRevocations(): Promise<void> {
  try {
    const cutoff = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
    await supabaseAdmin
      .from("revoked_sessions")
      .delete()
      .lt("revoked_at", cutoff);
  } catch (err) {
    console.error("Revocation cleanup failed:", err);
  }
}
