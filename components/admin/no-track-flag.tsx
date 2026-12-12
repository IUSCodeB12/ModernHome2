"use client";

import { useEffect } from "react";
import { NO_TRACK_KEY } from "@/lib/analytics/client";

/**
 * Marks this browser as the owner's so their own visits to the public site
 * aren't counted. Mounted in the admin layout — opening the dashboard once is
 * enough. Per-browser, so it survives sign-out.
 */
export function NoTrackFlag() {
  useEffect(() => {
    try {
      window.localStorage.setItem(NO_TRACK_KEY, "1");
    } catch {
      // Storage blocked — nothing to do.
    }
  }, []);
  return null;
}
