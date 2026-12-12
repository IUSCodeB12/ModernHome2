"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Whether the signed-in user is an admin, read in the browser so the public
 * header can offer a dashboard link without making the layout dynamic (same
 * reasoning as `useSessionEmail`).
 *
 * Display only. RLS lets a user read their own profile row, and nothing here
 * grants access: /admin is still gated by the middleware and `assertAdmin`.
 * Pass the email from `useSessionEmail` so it re-checks on sign-in/out.
 */
export function useIsAdmin(email: string | null | undefined): boolean {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!email) {
      setIsAdmin(false);
      return;
    }
    const supabase = createClient();
    let active = true;

    (async () => {
      const { data: session } = await supabase.auth.getSession();
      const userId = session.session?.user.id;
      if (!userId) return;
      const { data } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();
      if (active) setIsAdmin(data?.role === "admin");
    })();

    return () => {
      active = false;
    };
  }, [email]);

  return isAdmin;
}
