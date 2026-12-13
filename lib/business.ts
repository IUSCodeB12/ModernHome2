/**
 * Business identity — the single source of truth.
 *
 * Every one of these values used to be hardcoded separately in the site
 * footer, the homepage trust strip and the invoice PDF. That's how the site
 * ended up publishing two different contact addresses
 * (`hello@example.com.au` and `hello@modernhome.com.au`) and printing a
 * placeholder ABN onto real tax invoices.
 *
 * `null` means "not registered yet". Consumers must **omit** a null value, not
 * substitute a stand-in. A plausible-looking `ABN 00 000 000 000` is worse
 * than showing nothing: it implies a registration that doesn't exist, on
 * documents a customer may rely on to claim a GST credit.
 *
 * TODO(company): fill these in once the entity is registered. Grep for
 * `BUSINESS.` to find every surface that changes when they land.
 *
 * NOTE: GST registration requires an ABN. While `abn` is null the invoice
 * PDF still renders a "GST (10%)" line, because the estimate and invoice
 * maths compute it — worth confirming with an accountant whether GST should
 * be charged at all before registration, since that's a tax decision rather
 * than a display one.
 */
import { BRAND } from "@/lib/brand";

export type BusinessIdentity = {
  /** Public-facing name. Safe to use anywhere. */
  tradingName: string;
  /** The name on the ABN record (for a sole trader, the owner's own name). */
  legalName: string | null;
  abn: string | null;
  /**
   * Registered for GST with the ATO. While false, invoices carry no GST line
   * and are titled "Invoice", not "Tax invoice" — an unregistered business
   * must not show or charge GST. Flip to true on the day registration lands.
   */
  gstRegistered: boolean;
  acn: string | null;
  /** Electrical contractor registration, for LED and hard-wired heater work. */
  electricalLicence: string | null;
  email: string | null;
  /**
   * The one number for single-number surfaces (emails, schema.org). Must be
   * one of `contacts` — the Victorian contact, since Melbourne is home base.
   */
  phone: string | null;
  /** Who to call, by region. Shown wherever the site lists contact details. */
  contacts: RegionalContact[];
  serviceArea: string;
  /** Governing law for the terms — Australian state or territory. */
  jurisdiction: string;
};

export type RegionalContact = {
  name: string;
  /** Short label, e.g. "VIC". */
  region: string;
  /** Display form, e.g. "+61 438 434 438". Use `telHref` for links. */
  phone: string;
};

const CONTACTS: RegionalContact[] = [
  { name: "Riwaz", region: "VIC", phone: "+61 438 434 438" },
  { name: "Harry", region: "ACT", phone: "+61 458 355 426" },
  { name: "Aayush", region: "NSW / QLD", phone: "+61 469 361 869" },
];

export const BUSINESS: BusinessIdentity = {
  tradingName: BRAND.name,
  // Sole trader; verified active on ABN Lookup 2026-12-13, not GST-registered.
  legalName: "Aayush Timalsina",
  abn: "97 851 594 042",
  gstRegistered: false,
  acn: null,
  electricalLicence: null,
  // A Gmail inbox until the domain mailbox is routed (docs/domain-email-setup.md §3).
  email: "studio55ace@gmail.com",
  phone: CONTACTS[0].phone,
  contacts: CONTACTS,
  serviceArea: "Greater Melbourne",
  jurisdiction: "Victoria",
};

/** Lead-in shown above the regional contact list. */
export const CONTACT_LEAD = "For more enquiries or urgent matters, please contact:";

/** "+61 438 434 438" → "tel:+61438434438". */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/**
 * True once the entity details are in place. The legal pages use this to show
 * a draft notice and stay out of search results until the real values land.
 */
export function isBusinessRegistered(): boolean {
  return Boolean(BUSINESS.abn && BUSINESS.legalName && BUSINESS.email);
}

/**
 * The name to use in a contract: "Aayush Timalsina trading as AceStudio55"
 * when the legal and trading names differ, so a customer can match both the
 * ABN record and the brand they booked with.
 */
export function contractingName(): string {
  const { legalName, tradingName } = BUSINESS;
  if (!legalName) return tradingName;
  return legalName === tradingName ? legalName : `${legalName} trading as ${tradingName}`;
}

/** What to call a bill: only a GST-registered business issues tax invoices. */
export function invoiceTitle(): "Tax invoice" | "Invoice" {
  return BUSINESS.gstRegistered ? "Tax invoice" : "Invoice";
}
