import type { EventType, TrackEvent } from "@/lib/analytics/schema";

/**
 * Browser-side sender for /api/track. Client-only.
 *
 * Off in development (so local browsing doesn't pollute production numbers)
 * unless NEXT_PUBLIC_ANALYTICS_DEV=1, and off in any browser that has opened
 * the admin dashboard — see components/admin/no-track-flag.tsx.
 */
export const NO_TRACK_KEY = "ms_no_track";

function enabled(): boolean {
  if (typeof window === "undefined") return false;
  if (
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_ANALYTICS_DEV !== "1"
  ) {
    return false;
  }
  try {
    return window.localStorage.getItem(NO_TRACK_KEY) !== "1";
  } catch {
    return true;
  }
}

export function track(
  type: EventType,
  extra: Omit<TrackEvent, "type" | "path"> & { path?: string } = {}
): void {
  if (!enabled()) return;
  const body = JSON.stringify({
    type,
    path: extra.path ?? window.location.pathname,
    ...extra,
  });
  try {
    const blob = new Blob([body], { type: "text/plain" });
    if (navigator.sendBeacon?.("/api/track", blob)) return;
  } catch {
    // Fall through to fetch.
  }
  fetch("/api/track", {
    method: "POST",
    body,
    keepalive: true,
    headers: { "content-type": "text/plain" },
  }).catch(() => {});
}
