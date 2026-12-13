import Link from "next/link";
import {
  ANALYTICS_RANGES,
  getAnalyticsData,
  parseRange,
} from "@/lib/admin/analytics-data";
import { KpiTiles } from "@/components/admin/analytics/kpi-tiles";
import { TrafficChart } from "@/components/admin/analytics/traffic-chart";
import { TopList } from "@/components/admin/analytics/top-list";
import { Funnel } from "@/components/admin/analytics/funnel";
import { LiveVisitors } from "@/components/admin/analytics/live-visitors";

export const dynamic = "force-dynamic";

const SOURCE_LABELS: Record<string, string> = {
  direct: "Direct / bookmark",
  google: "Google",
  bing: "Bing",
  duckduckgo: "DuckDuckGo",
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X (Twitter)",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  youtube: "YouTube",
  hipages: "hipages",
  airtasker: "Airtasker",
};

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const range = parseRange((await searchParams).range);
  const { stats, demo, error } = await getAnalyticsData(range);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            {demo
              ? "Demo data — Supabase not configured."
              : "Cookie-free visitor stats. Visits from this browser aren't counted."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LiveVisitors />
          <nav className="flex rounded-lg border p-0.5 text-sm" aria-label="Date range">
            {ANALYTICS_RANGES.map((r) => (
              <Link
                key={r}
                href={`/admin/analytics?range=${r}`}
                aria-current={r === range ? "page" : undefined}
                className={`whitespace-nowrap rounded-md px-3 py-1 transition-colors ${r === range ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
              >
                {r} days
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {error}
        </div>
      )}

      <KpiTiles totals={stats.totals} previous={stats.previous} />
      <TrafficChart daily={stats.daily} />

      <div className="grid gap-6 lg:grid-cols-2">
        <TopList title="Top pages" unit="Views" items={stats.pages} />
        <TopList
          title="Traffic sources"
          unit="Visitors"
          items={stats.sources}
          format={(s) => SOURCE_LABELS[s] ?? s}
        />
        <Funnel totals={stats.totals} />
        <TopList title="Locations" unit="Visitors" items={stats.locations} />
        <TopList title="Devices" unit="Visitors" items={stats.devices} format={capitalise} />
        <TopList title="Browsers" unit="Visitors" items={stats.browsers} />
      </div>
    </div>
  );
}
