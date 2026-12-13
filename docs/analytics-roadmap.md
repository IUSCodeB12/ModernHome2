# Analytics — upgrade roadmap

**Status: planned, not started.** Written 2026-12-13 after the first version shipped
(PR #1). Pick items from here when analytics work resumes; each section says what it
needs and roughly how big it is.

## What exists today (v1)

- Cookie-free tracking: `components/site/page-tracker.tsx` → `app/api/track/route.ts`
  → `public.site_events`. Visitor id = daily-rotating hash; IP never stored.
- Events: `pageview`, `quote_start`, `quote_submit`.
- Columns: path, referrer host, source channel, utm medium/campaign, device, browser,
  country, region (state).
- `/admin/analytics`: totals vs previous period, daily chart, top pages, sources,
  devices, browsers, locations, a 3-step funnel, live "on site now".
- All aggregation in `site_stats()` (Postgres, admin-checked).
- File map: `docs/features.md` → "Site analytics".

**Ground rules for every upgrade:** stay cookie-free, store no IP or personal data in
`site_events`, admin-only reads, and keep tracking out of middleware so marketing pages
stay CDN-cached.

---

## Recommended order

1 and 2 first — they share groundwork and answer the two revenue questions: *where do
customers give up?* and *which marketing actually pays?* Then 3. The rest as wanted.

### 1. Quote wizard step drop-off (by service) — **high value, small**
Today we only see started → submitted. Track each wizard step so the owner can see
e.g. "60% of TV-mounting starters leave at the Time step" (slots don't suit people).

- New event type `quote_step` with a `step` value (`details`, `time`, `contact`,
  `review`) and the service slug. Fire from `components/quote/wizard.tsx` where `update({ step })`
  moves forward.
- Migration: widen the `type` check, add nullable `step text` and `service text`
  columns, extend `site_stats()` with a per-service step funnel.
- UI: replace the 3-bar funnel with a 6-step funnel and a service picker.

### 2. Lead source → booked → paid revenue — **high value, medium**
Answer "Facebook brought 200 visits and $0; Google brought 80 and $3,400".

- On landing, keep the first-touch source/utm in `sessionStorage` (per tab, not a
  cookie, gone when the tab closes).
- Send it with the quote submission; store `lead_source`, `lead_medium`,
  `lead_campaign` on `quote_requests` (new nullable columns).
- New admin query joining `quote_requests` → `bookings` → `invoices` (paid) grouped by
  source: requests, booked jobs, paid revenue, revenue per visit.
- UI: a "Marketing ROI" table on the analytics page.
- Privacy note: this links a *source* to a customer's own enquiry — no browsing
  history — but mention it in the privacy policy's section 7.

### 3. Suburb demand map + busy-hours heatmap — **medium value, small**
- Store `city` from Vercel's `x-vercel-ip-city` header (URL-encoded; decode it).
- Heatmap: day-of-week × hour (Melbourne time) of visits and quote starts — when to
  run ads and be near the phone.
- Suburb list/map of visitors and quote requests (requests already carry a real
  suburb + postcode, which is more accurate than IP city).

### 4. Campaign link + QR code builder — **medium value, small**
- Admin form: destination page + source/campaign → tagged URL + downloadable QR
  (flyers, van signage, Facebook posts, letterbox drops).
- Saved list of campaigns showing visits and quotes from each (uses the existing
  `source`/`utm_campaign` columns).

### 5. Real-user page speed (Core Web Vitals) — **medium value, small**
- Report LCP, INP and CLS from visitors' browsers (`web-vitals` package or Next's
  `useReportWebVitals`) via the same beacon route, as a new event type.
- Show p75 per page and device. Worth watching because of the 3D room and the
  Lighthouse ≥ 95 target; also feeds Google ranking.

### 6. Engagement — **lower value, medium**
- Time on page (visibility-aware heartbeat or a single "page hidden" beacon with
  duration), scroll depth on service pages, exit pages, bounce rate.
- Watch row volume: heartbeats multiply events — prefer one beacon per page view.

### 7. Custom date range + CSV export — **lower value, small**
- Date-range picker alongside 7/30/90; compare-to-same-period-last-year.
- CSV export of the stats JSON for the accountant or seasonal comparison.

## Housekeeping to do at some point
- Retention: schedule the 13-month delete (commented in the migration) once pg_cron
  is enabled.
- If volume grows past ~1M rows, add a daily rollup table and have `site_stats()`
  read from it for older days.
