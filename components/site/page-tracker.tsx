"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { track } from "@/lib/analytics/client";

/**
 * Sends a pageview on every client-side route change. Mounted once in the
 * site layout inside <Suspense> — useSearchParams would otherwise opt the
 * whole layout out of static rendering.
 *
 * The referrer and UTM tags only mean something on the landing page; after
 * that, document.referrer still points at the original source and would
 * credit every internal navigation to it.
 */
export function PageTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const landed = useRef(false);

  useEffect(() => {
    if (!landed.current) {
      landed.current = true;
      track("pageview", {
        path: pathname,
        referrer: document.referrer || undefined,
        utmSource: searchParams.get("utm_source") ?? undefined,
        utmMedium: searchParams.get("utm_medium") ?? undefined,
        utmCampaign: searchParams.get("utm_campaign") ?? undefined,
      });
      return;
    }
    track("pageview", { path: pathname });
    // Pathname only: a query-string change on the same page isn't a new view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}
