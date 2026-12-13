/**
 * Schema.org JSON-LD builders. Pure functions returning plain objects that
 * get serialised into <script type="application/ld+json">. No side effects.
 */
import type { ServiceWithQuestions } from "@/lib/quote/types";
import type { ServiceFaq } from "@/lib/services/content";
import { BRAND, SITE_ORIGIN } from "@/lib/brand";
import { BUSINESS } from "@/lib/business";

export const SITE_URL = SITE_ORIGIN;

/**
 * This file used to declare its own `BUSINESS` const with the name and service
 * area hardcoded — a second source of truth that would have drifted from
 * `lib/business.ts` the moment either changed. Both now come from one place.
 */
const BUSINESS_LD = {
  name: BRAND.name,
  areaServed: BUSINESS.serviceArea,
  region: "AU",
} as const;

/** Stable id so Service entries can point at the one business node. */
const BUSINESS_ID = `${SITE_URL}/#business`;

/** "VIC" / "NSW / QLD" → ISO 3166-2 codes for a contactPoint's areaServed. */
function regionCodes(region: string): string[] {
  return region.split("/").map((r) => `AU-${r.trim()}`);
}

/**
 * LocalBusiness — describes the tradie business itself (site-wide). Phone,
 * locality and contacts are what Google's local results match on; omitted
 * fields (email, ABN) are left out rather than faked.
 */
export function localBusinessLd() {
  return {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    "@id": BUSINESS_ID,
    name: BUSINESS_LD.name,
    url: SITE_URL,
    image: `${SITE_URL}/opengraph-image`,
    logo: `${SITE_URL}/icon.png`,
    ...(BUSINESS.phone ? { telephone: BUSINESS.phone } : {}),
    ...(BUSINESS.email ? { email: BUSINESS.email } : {}),
    ...(BUSINESS.abn ? { taxID: `ABN ${BUSINESS.abn}` } : {}),
    areaServed: { "@type": "City", name: "Melbourne" },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Melbourne",
      addressRegion: "VIC",
      addressCountry: BUSINESS_LD.region,
    },
    contactPoint: BUSINESS.contacts.map((c) => ({
      "@type": "ContactPoint",
      contactType: "customer service",
      name: c.name,
      telephone: c.phone,
      areaServed: regionCodes(c.region),
      availableLanguage: "en-AU",
    })),
    priceRange: "$$",
  };
}

/** Service — a single installable service, with its provider + area. */
export function serviceLd(service: ServiceWithQuestions) {
  const price = (service.base_price_cents ?? 0) / 100;
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description:
      service.description ??
      `Fixed-price ${service.name} in ${BUSINESS_LD.areaServed}, booked online.`,
    url: `${SITE_URL}/services/${service.slug}`,
    areaServed: BUSINESS_LD.areaServed,
    provider: {
      "@type": "HomeAndConstructionBusiness",
      "@id": BUSINESS_ID,
      name: BUSINESS_LD.name,
      url: SITE_URL,
    },
    offers: {
      "@type": "Offer",
      price: price.toFixed(2),
      priceCurrency: "AUD",
      availability: "https://schema.org/InStock",
    },
  };
}

/** FAQPage — from a list of Q&A pairs. */
export function faqLd(faqs: ServiceFaq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

/** BreadcrumbList — a trail of { name, path } items (path relative to root). */
export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}
