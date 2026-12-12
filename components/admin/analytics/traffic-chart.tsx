"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import type { AnalyticsStats } from "@/lib/admin/analytics-data";

const W = 800;
const H = 220;
const PAD = { top: 12, right: 8, bottom: 24, left: 36 };

/**
 * Visitors (filled) and page views (line) per day. Hand-rolled SVG — one
 * chart didn't justify a charting dependency in the admin bundle.
 */
export function TrafficChart({ daily }: { daily: AnalyticsStats["daily"] }) {
  const [hover, setHover] = useState<number | null>(null);

  const { max, x, y, ticks } = useMemo(() => {
    const max = Math.max(4, ...daily.map((d) => d.pageviews));
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    const x = (i: number) =>
      PAD.left + (daily.length <= 1 ? innerW / 2 : (i / (daily.length - 1)) * innerW);
    const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
    const ticks = [0, Math.round(max / 2), max];
    return { max, x, y, ticks };
  }, [daily]);

  if (daily.length === 0) {
    return (
      <section className="rounded-xl border p-4">
        <h2 className="mb-3 font-medium">Traffic</h2>
        <p className="py-16 text-center text-sm text-muted-foreground">
          No visits recorded in this period yet.
        </p>
      </section>
    );
  }

  const line = (key: "visitors" | "pageviews") =>
    daily.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d[key])}`).join(" ");
  const area = `${line("visitors")} L${x(daily.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  // Roughly six date labels regardless of range.
  const labelEvery = Math.max(1, Math.ceil(daily.length / 6));
  const active = hover !== null ? daily[hover] : null;

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const t = (px - PAD.left) / (W - PAD.left - PAD.right);
    setHover(Math.min(daily.length - 1, Math.max(0, Math.round(t * (daily.length - 1)))));
  }

  return (
    <section className="rounded-xl border p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">Traffic</h2>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-brand" /> Visitors
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-foreground/50" /> Page views
          </span>
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-none select-none"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label={`Daily visitors and page views, peak ${max} page views`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="stroke-border" strokeDasharray={t ? "3 4" : undefined} />
              <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">
                {t}
              </text>
            </g>
          ))}
          <path d={area} className="fill-brand/20" />
          <path d={line("visitors")} className="fill-none stroke-brand" strokeWidth={2} strokeLinejoin="round" />
          <path d={line("pageviews")} className="fill-none stroke-foreground/50" strokeWidth={1.5} strokeLinejoin="round" />
          {daily.map((d, i) =>
            i % labelEvery === 0 ? (
              <text key={d.day} x={x(i)} y={H - 6} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                {format(parseISO(d.day), "d MMM")}
              </text>
            ) : null
          )}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} className="stroke-foreground/30" />
              <circle cx={x(hover)} cy={y(daily[hover].visitors)} r={4} className="fill-brand stroke-background" strokeWidth={2} />
              <circle cx={x(hover)} cy={y(daily[hover].pageviews)} r={3} className="fill-foreground/60" />
            </g>
          )}
        </svg>

        {active && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md"
            style={{ left: `${(x(hover) / W) * 100}%` }}
          >
            <p className="font-medium">{format(parseISO(active.day), "EEE d MMM")}</p>
            <p className="tabular-nums">{active.visitors} visitors</p>
            <p className="tabular-nums text-muted-foreground">{active.pageviews} page views</p>
          </div>
        )}
      </div>
    </section>
  );
}
