"use server";

import { adminAction, type ActionResult } from "@/lib/admin/guard";
import { isSupabaseConfigured } from "@/lib/supabase/admin";

/**
 * Visitors active in the last five minutes, for the live badge. Uses the
 * session client, not service role: site_live_visitors checks is_admin(),
 * which needs a real auth.uid().
 */
export async function getLiveVisitors(): Promise<ActionResult<number>> {
  if (!isSupabaseConfigured()) return { ok: true, data: 2 };

  return adminAction(async ({ supabase }) => {
    const { data, error } = await supabase.rpc("site_live_visitors");
    if (error) throw error;
    return data ?? 0;
  });
}
