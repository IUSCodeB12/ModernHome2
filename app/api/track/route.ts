import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { trackEventSchema } from "@/lib/analytics/schema";
import {
  classifySource,
  isBot,
  isTrackablePath,
  normalisePath,
  parseDevice,
  referrerHost,
} from "@/lib/analytics/parse";
import { clientIp, visitorId } from "@/lib/analytics/visitor-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Analytics beacon sink. Lives in a route rather than middleware so the
 * marketing pages stay CDN-cached — the browser fires this after the page has
 * already been served (components/site/page-tracker.tsx).
 *
 * Always answers 204, valid or not. Tracking must never surface an error to a
 * visitor, and echoing validation detail would only help someone script it.
 */
export async function POST(req: Request) {
  try {
    await record(req);
  } catch (err) {
    console.error("[track]", err);
  }
  return new Response(null, { status: 204 });
}

async function record(req: Request) {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;

  // Same-origin only. sendBeacon always sends Origin on a POST, so a missing
  // or foreign one is a script, not our tracker.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return;

  const ua = req.headers.get("user-agent");
  if (isBot(ua)) return;

  // Sent as text/plain so sendBeacon never triggers a preflight.
  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return;
  }
  const parsed = trackEventSchema.safeParse(body);
  if (!parsed.success) return;
  const event = parsed.data;

  const path = normalisePath(event.path);
  if (!isTrackablePath(path)) return;

  const secret =
    process.env.ANALYTICS_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ip = clientIp(
    req.headers.get("x-forwarded-for"),
    req.headers.get("x-real-ip")
  );
  const { device, browser } = parseDevice(ua!);
  const refHost = referrerHost(event.referrer);

  const { error } = await createAdminClient().from("site_events").insert({
    type: event.type,
    path,
    visitor_id: visitorId(ip, ua!, secret),
    referrer_host: refHost === host.replace(/^www\./, "") ? null : refHost,
    source: classifySource(event.referrer, event.utmSource, host),
    utm_medium: event.utmMedium?.toLowerCase() || null,
    utm_campaign: event.utmCampaign?.toLowerCase() || null,
    device,
    browser,
    // Vercel's edge geolocation. Absent locally, which reads as "Unknown".
    country: req.headers.get("x-vercel-ip-country") || null,
    region: req.headers.get("x-vercel-ip-country-region") || null,
  });
  if (error) throw error;
}
