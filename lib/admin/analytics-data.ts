import { subDays } from "date-fns";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { demoAnalytics } from "@/lib/admin/demo";

export const ANALYTICS_RANGES = [7, 30, 90] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

export type AnalyticsTotals = {
  visitors: number;
  pageviews: number;
  quoteStarts: number;
  quoteSubmits: number;
};

export type RankedItem = { label: string; value: number };

/** Shape returned by the `site_stats` Postgres function. */
export type AnalyticsStats = {
  totals: AnalyticsTotals;
  previous: AnalyticsTotals;
  daily: { day: string; visitors: number; pageviews: number }[];
  pages: RankedItem[];
  sources: RankedItem[];
  devices: RankedItem[];
  browsers: RankedItem[];
  locations: RankedItem[];
};

export function parseRange(value: string | undefined): AnalyticsRange {
  const n = Number(value);
  return (ANALYTICS_RANGES as readonly number[]).includes(n)
    ? (n as AnalyticsRange)
    : 30;
}

export async function getAnalyticsData(range: AnalyticsRange): Promise<{
  stats: AnalyticsStats;
  demo: boolean;
  error: string | null;
}> {
  if (!isSupabaseConfigured()) {
    return { stats: demoAnalytics(range), demo: true, error: null };
  }

  const now = new Date();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("site_stats", {
    p_from: subDays(now, range).toISOString(),
    p_to: now.toISOString(),
  });

  if (error) {
    // Most likely the migration hasn't been run yet — say so instead of
    // rendering a page of zeros that looks like nobody visited.
    console.error("[analytics]", error);
    return {
      stats: emptyStats(),
      demo: false,
      error:
        ["PGRST202", "PGRST205", "42P01", "42883"].includes(error.code)
          ? "The analytics tables aren't in the database yet — run the site_analytics migration in Supabase."
          : error.message,
    };
  }

  return { stats: data as unknown as AnalyticsStats, demo: false, error: null };
}

function emptyStats(): AnalyticsStats {
  const zero = { visitors: 0, pageviews: 0, quoteStarts: 0, quoteSubmits: 0 };
  return {
    totals: zero,
    previous: zero,
    daily: [],
    pages: [],
    sources: [],
    devices: [],
    browsers: [],
    locations: [],
  };
}
