import { describe, expect, it } from "vitest";
import {
  classifySource,
  isBot,
  isTrackablePath,
  normalisePath,
  parseDevice,
} from "@/lib/analytics/parse";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const IPAD =
  "Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";
const ANDROID_TABLET =
  "Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const WINDOWS_EDGE =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 Edg/126.0";
const WINDOWS_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const MAC_FIREFOX =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.5; rv:127.0) Gecko/20100101 Firefox/127.0";
const SAMSUNG =
  "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36";

describe("isBot", () => {
  it("flags crawlers, link previews and scripts", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBot("facebookexternalhit/1.1")).toBe(true);
    expect(isBot("curl/8.4.0")).toBe(true);
    expect(isBot("Mozilla/5.0 ... HeadlessChrome/126.0")).toBe(true);
  });

  it("treats a missing user agent as a bot", () => {
    expect(isBot(null)).toBe(true);
    expect(isBot("")).toBe(true);
  });

  it("lets real browsers through", () => {
    expect(isBot(IPHONE_SAFARI)).toBe(false);
    expect(isBot(WINDOWS_CHROME)).toBe(false);
  });
});

describe("parseDevice", () => {
  it("separates phones, tablets and desktops", () => {
    expect(parseDevice(IPHONE_SAFARI).device).toBe("mobile");
    expect(parseDevice(ANDROID_CHROME).device).toBe("mobile");
    expect(parseDevice(IPAD).device).toBe("tablet");
    // Android without "Mobile" is a tablet.
    expect(parseDevice(ANDROID_TABLET).device).toBe("tablet");
    expect(parseDevice(WINDOWS_CHROME).device).toBe("desktop");
  });

  it("names the browser family, not the engine it embeds", () => {
    expect(parseDevice(WINDOWS_EDGE).browser).toBe("Edge");
    expect(parseDevice(SAMSUNG).browser).toBe("Samsung Internet");
    expect(parseDevice(WINDOWS_CHROME).browser).toBe("Chrome");
    expect(parseDevice(IPHONE_SAFARI).browser).toBe("Safari");
    expect(parseDevice(MAC_FIREFOX).browser).toBe("Firefox");
  });
});

describe("classifySource", () => {
  const site = "www.acestudio55.com.au";

  it("prefers utm_source over the referrer", () => {
    expect(
      classifySource("https://www.google.com/", "Flyer", site)
    ).toBe("flyer");
  });

  it("groups known referrers into channels", () => {
    expect(classifySource("https://www.google.com.au/", null, site)).toBe("google");
    expect(classifySource("https://l.facebook.com/l.php", null, site)).toBe("facebook");
    expect(classifySource("https://m.facebook.com/", null, site)).toBe("facebook");
    expect(classifySource("https://t.co/abc", null, site)).toBe("x");
    expect(classifySource("https://www.instagram.com/", null, site)).toBe("instagram");
  });

  it("counts no referrer and our own pages as direct", () => {
    expect(classifySource("", null, site)).toBe("direct");
    expect(classifySource(undefined, undefined, site)).toBe("direct");
    expect(classifySource("https://acestudio55.com.au/services", null, site)).toBe("direct");
    expect(classifySource("not a url", null, site)).toBe("direct");
  });

  it("keeps unknown referrers as their bare host", () => {
    expect(classifySource("https://www.someblog.net/post", null, site)).toBe("someblog.net");
  });
});

describe("normalisePath", () => {
  it("strips query strings and hashes, which can carry personal data", () => {
    expect(normalisePath("/quote?email=a@b.com")).toBe("/quote");
    expect(normalisePath("/services#tv")).toBe("/services");
  });

  it("drops trailing slashes but keeps the root", () => {
    expect(normalisePath("/services/")).toBe("/services");
    expect(normalisePath("/")).toBe("/");
    expect(normalisePath("")).toBe("/");
  });

  it("caps length to the column limit", () => {
    expect(normalisePath("/" + "a".repeat(500))).toHaveLength(300);
  });
});

describe("isTrackablePath", () => {
  it("excludes private areas", () => {
    expect(isTrackablePath("/admin")).toBe(false);
    expect(isTrackablePath("/admin/quotes")).toBe(false);
    expect(isTrackablePath("/portal/123")).toBe(false);
    expect(isTrackablePath("/auth/confirm")).toBe(false);
  });

  it("includes the marketing site, even paths that merely start alike", () => {
    expect(isTrackablePath("/")).toBe(true);
    expect(isTrackablePath("/services")).toBe(true);
    expect(isTrackablePath("/administration-tips")).toBe(true);
  });
});
