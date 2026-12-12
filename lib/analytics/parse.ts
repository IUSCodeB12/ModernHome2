/**
 * Request → analytics fields. Pure so the classification rules are
 * unit-testable; app/api/track passes the raw header values in.
 *
 * Deliberately regex-based rather than a UA-parsing dependency: the dashboard
 * only needs mobile/tablet/desktop and a browser family, and a full parser
 * would ship ~30 KB to a route that runs on every page view.
 */

export type Device = "mobile" | "tablet" | "desktop";

const BOT_RE =
  /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|headless|lighthouse|pagespeed|vercel|curl|wget|python-requests|axios|node-fetch|go-http-client/i;

export function isBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true;
  return BOT_RE.test(userAgent);
}

export function parseDevice(userAgent: string): {
  device: Device;
  browser: string;
} {
  const device: Device = /iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(
    userAgent
  )
    ? "tablet"
    : /Mobi|iPhone|iPod|Android/i.test(userAgent)
      ? "mobile"
      : "desktop";

  // Order matters: Edge and Samsung embed "Chrome", Chrome embeds "Safari".
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /SamsungBrowser/.test(userAgent)
      ? "Samsung Internet"
      : /OPR\/|Opera/.test(userAgent)
        ? "Opera"
        : /Firefox\/|FxiOS/.test(userAgent)
          ? "Firefox"
          : /Chrome\/|CriOS/.test(userAgent)
            ? "Chrome"
            : /Safari\//.test(userAgent)
              ? "Safari"
              : "Other";

  return { device, browser };
}

/** Known referrer hosts, grouped into the channel the owner thinks in. */
const CHANNELS: [RegExp, string][] = [
  [/(^|\.)google\./, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "linkedin"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)youtube\.com$|^youtu\.be$/, "youtube"],
  [/(^|\.)hipages\.com\.au$/, "hipages"],
  [/(^|\.)airtasker\.com$/, "airtasker"],
];

export function referrerHost(referrer: string | null | undefined): string | null {
  if (!referrer) return null;
  try {
    return new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

/**
 * The channel a visit came from. A utm_source always wins — it's the owner
 * labelling their own link. Otherwise the referrer host, grouped; our own
 * host or no referrer at all is "direct".
 */
export function classifySource(
  referrer: string | null | undefined,
  utmSource: string | null | undefined,
  siteHost: string
): string {
  const utm = utmSource?.trim().toLowerCase();
  if (utm) return utm.slice(0, 60);

  const host = referrerHost(referrer);
  const own = siteHost.replace(/^www\./, "").toLowerCase();
  if (!host || host === own || host === "localhost") return "direct";

  for (const [re, channel] of CHANNELS) {
    if (re.test(host)) return channel;
  }
  return host;
}

/**
 * Path as stored: no query or hash (those can carry emails or tokens), no
 * trailing slash, capped to the column limit.
 */
export function normalisePath(path: string): string {
  let p = path.split(/[?#]/)[0] || "/";
  if (!p.startsWith("/")) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p.slice(0, 300);
}

/** Routes that are never counted — private areas, not the marketing site. */
export function isTrackablePath(path: string): boolean {
  return !/^\/(admin|portal|auth|api)(\/|$)/.test(path);
}
