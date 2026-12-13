"use client";

import { useEffect, useState } from "react";
import { getLiveVisitors } from "@/app/(admin)/admin/(dashboard)/analytics/actions";

const POLL_MS = 30_000;

/** "N on site now" — polls rather than subscribing, since a 30s lag is fine. */
export function LiveVisitors() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      // Skip while the tab is hidden; resumes on the next tick.
      if (document.visibilityState === "hidden") return;
      const res = await getLiveVisitors();
      if (!cancelled && res.ok) setCount(res.data);
    }
    load();
    const id = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const live = (count ?? 0) > 0;

  return (
    <div className="flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm">
      <span className="relative flex size-2.5">
        {live && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
        )}
        <span
          className={`relative inline-flex size-2.5 rounded-full ${live ? "bg-emerald-500" : "bg-muted-foreground/40"}`}
        />
      </span>
      <span className="font-medium tabular-nums">{count ?? "–"}</span>
      <span className="text-muted-foreground">on site now</span>
    </div>
  );
}
