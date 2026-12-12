import { z } from "zod";

export const EVENT_TYPES = ["pageview", "quote_start", "quote_submit"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

/** Body of a beacon to /api/track. Shared by the client sender and the route. */
export const trackEventSchema = z.object({
  type: z.enum(EVENT_TYPES),
  path: z.string().min(1).max(2000),
  referrer: z.string().max(2000).optional(),
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
});

export type TrackEvent = z.infer<typeof trackEventSchema>;
