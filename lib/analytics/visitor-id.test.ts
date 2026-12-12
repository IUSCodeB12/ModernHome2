import { describe, expect, it } from "vitest";
import { clientIp, visitorId } from "@/lib/analytics/visitor-id";

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)";
// 10:00 and 23:00 on 12 Dec in Melbourne (UTC+11).
const MORNING = new Date("2026-12-11T23:00:00Z");
const NIGHT = new Date("2026-12-12T12:00:00Z");
// 00:30 on 13 Dec in Melbourne.
const NEXT_DAY = new Date("2026-12-12T13:30:00Z");

describe("visitorId", () => {
  it("is stable for the same visitor within a Melbourne day", () => {
    expect(visitorId("1.2.3.4", UA, "s", MORNING)).toBe(
      visitorId("1.2.3.4", UA, "s", NIGHT)
    );
  });

  it("rotates at Melbourne midnight, not UTC midnight", () => {
    expect(visitorId("1.2.3.4", UA, "s", NIGHT)).not.toBe(
      visitorId("1.2.3.4", UA, "s", NEXT_DAY)
    );
  });

  it("differs by IP, user agent and secret", () => {
    const base = visitorId("1.2.3.4", UA, "s", MORNING);
    expect(visitorId("1.2.3.5", UA, "s", MORNING)).not.toBe(base);
    expect(visitorId("1.2.3.4", UA + "x", "s", MORNING)).not.toBe(base);
    expect(visitorId("1.2.3.4", UA, "t", MORNING)).not.toBe(base);
  });

  it("never contains the IP", () => {
    const id = visitorId("203.0.113.9", UA, "s", MORNING);
    expect(id).toMatch(/^[0-9a-f]{16}$/);
    expect(id).not.toContain("203");
  });
});

describe("clientIp", () => {
  it("takes the first x-forwarded-for hop", () => {
    expect(clientIp("203.0.113.9, 10.0.0.1", null)).toBe("203.0.113.9");
  });

  it("falls back to x-real-ip, then a placeholder", () => {
    expect(clientIp(null, "198.51.100.2")).toBe("198.51.100.2");
    expect(clientIp(null, null)).toBe("0.0.0.0");
  });
});
