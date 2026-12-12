import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { AnalyticsTotals } from "@/lib/admin/analytics-data";

function change(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

function conversion(t: AnalyticsTotals): number {
  return t.visitors ? (t.quoteSubmits / t.visitors) * 100 : 0;
}

export function KpiTiles({
  totals,
  previous,
}: {
  totals: AnalyticsTotals;
  previous: AnalyticsTotals;
}) {
  const conv = conversion(totals);
  const prevConv = conversion(previous);
  const tiles = [
    { label: "Visitors", value: totals.visitors, delta: change(totals.visitors, previous.visitors) },
    { label: "Page views", value: totals.pageviews, delta: change(totals.pageviews, previous.pageviews) },
    { label: "Quotes started", value: totals.quoteStarts, delta: change(totals.quoteStarts, previous.quoteStarts) },
    { label: "Quotes submitted", value: totals.quoteSubmits, delta: change(totals.quoteSubmits, previous.quoteSubmits) },
    {
      label: "Conversion",
      value: `${conv.toFixed(1)}%`,
      delta: prevConv ? Math.round(((conv - prevConv) / prevConv) * 100) : null,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-xl border p-4">
          <span className="text-sm text-muted-foreground">{t.label}</span>
          <p className="mt-2 text-2xl font-bold tabular-nums">
            {typeof t.value === "number" ? t.value.toLocaleString("en-AU") : t.value}
          </p>
          {t.delta !== null ? (
            <p
              className={`mt-1 flex items-center gap-0.5 text-xs font-medium ${t.delta >= 0 ? "text-emerald-600" : "text-red-600"}`}
            >
              {t.delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
              {Math.abs(t.delta)}% vs previous period
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">No earlier data</p>
          )}
        </div>
      ))}
    </div>
  );
}
