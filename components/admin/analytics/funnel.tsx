import type { AnalyticsTotals } from "@/lib/admin/analytics-data";

/** Visitors → started a quote → submitted one. */
export function Funnel({ totals }: { totals: AnalyticsTotals }) {
  const steps = [
    { label: "Visited the site", value: totals.visitors },
    { label: "Started a quote", value: totals.quoteStarts },
    { label: "Submitted a quote", value: totals.quoteSubmits },
  ];
  const top = Math.max(1, totals.visitors);

  return (
    <section className="rounded-xl border p-4">
      <h2 className="mb-4 font-medium">Quote funnel</h2>
      <ol className="space-y-3">
        {steps.map((step, i) => {
          const pct = (step.value / top) * 100;
          const fromPrev = i > 0 && steps[i - 1].value > 0
            ? Math.round((step.value / steps[i - 1].value) * 100)
            : null;
          return (
            <li key={step.label}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span>{step.label}</span>
                <span className="tabular-nums">
                  <span className="font-medium">{step.value.toLocaleString("en-AU")}</span>
                  {fromPrev !== null && (
                    <span className="ml-2 text-xs text-muted-foreground">{fromPrev}% of previous step</span>
                  )}
                </span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-brand transition-all"
                  style={{ width: `${Math.max(pct, step.value ? 1.5 : 0)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
