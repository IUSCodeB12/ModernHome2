import { createHash } from "node:crypto";
import { formatInTimeZone } from "date-fns-tz";

/**
 * Cookie-free visitor id: a hash of (secret, Melbourne date, IP, UA).
 *
 * The date in the hash is the privacy property — the same person gets a new
 * id every day, so ids can't be joined across days and the table never
 * becomes a browsing history. The IP only ever exists in this function's
 * arguments; it is not stored. The secret stops anyone who sees an id from
 * brute-forcing it back to an IP.
 */
export function visitorId(
  ip: string,
  userAgent: string,
  secret: string,
  now: Date = new Date()
): string {
  const day = formatInTimeZone(now, "Australia/Melbourne", "yyyy-MM-dd");
  return createHash("sha256")
    .update(`${secret}|${day}|${ip}|${userAgent}`)
    .digest("hex")
    .slice(0, 16);
}

/** First hop of x-forwarded-for — the client, as Vercel's proxy sees it. */
export function clientIp(forwardedFor: string | null, realIp: string | null): string {
  return forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "0.0.0.0";
}
