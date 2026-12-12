import type { RankedItem } from "@/lib/admin/analytics-data";

/** Ranked list with proportional bars — pages, sources, devices, locations. */
export function TopList({
  title,
  unit,
  items,
  format = (label) => label,
}: {
  title: string;
  unit: string;
  items: RankedItem[];
  format?: (label: string) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <section className="rounded-xl border p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-medium">{title}</h2>
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No data yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li key={item.label} className="relative flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm">
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 rounded-md bg-brand/15"
                style={{ width: `${(item.value / max) * 100}%` }}
              />
              <span className="relative truncate">{format(item.label)}</span>
              <span className="relative font-medium tabular-nums">
                {item.value.toLocaleString("en-AU")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
