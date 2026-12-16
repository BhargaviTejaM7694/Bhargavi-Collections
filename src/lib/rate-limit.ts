import { supabaseAdmin } from "@/lib/supabase-server";

export async function isRateLimited(
  key: string,
  maxAttempts: number,
  windowMs: number
): Promise<boolean> {
  const windowStart = new Date(Date.now() - windowMs).toISOString();

  try {
    await supabaseAdmin
      .from("rate_limits")
      .delete()
      .lt("created_at", new Date(Date.now() - windowMs * 2).toISOString());

    const { count, error } = await supabaseAdmin
      .from("rate_limits")
      .select("*", { count: "exact", head: true })
      .eq("key", key)
      .gte("created_at", windowStart);

    if (error) {
      console.error("Rate limit check failed:", error);
      return false;
    }

    if ((count || 0) >= maxAttempts) {
      return true;
    }

    await supabaseAdmin
      .from("rate_limits")
      .insert({ key, created_at: new Date().toISOString() });

    return false;
  } catch (err) {
    console.error("Rate limit error:", err);
    return false;
  }
}
