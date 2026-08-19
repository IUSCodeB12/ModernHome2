import { formatInTimeZone } from "date-fns-tz";
import { BUSINESS_TIME_ZONE } from "@/lib/slots";
import { BRAND, SITE_ORIGIN } from "@/lib/brand";
import { BUSINESS } from "@/lib/business";

/**
 * The email content model, and the two renderers that consume it.
 *
 * Templates describe what an email *says* as structured blocks, never as
 * markup. Both the HTML and the plain-text renderer read those same blocks, so
 * the two parts of a multipart email cannot drift — previously there was no
 * text part at all, which is a deliverability penalty on a domain sitting
 * behind `p=quarantine`.
 *
 * **Facts, not bolded prose.** Dates and amounts belong in a `facts` block,
 * not interpolated into a sentence. A missing value then disappears cleanly
 * with its label instead of rendering "confirmed for **&nbsp;**" — the old
 * formatters returned `""` on bad input, so a null slot produced a confident
 * sentence with a hole in it. Formatters here return `null` and null rows are
 * dropped.
 */

/** One label/value row. A null value means "unknown" and is omitted entirely. */
export type Fact = { label: string; value: string | null };

export type Block =
  | { kind: "heading"; text: string }
  /** Small brass label above a heading, echoing the site's section eyebrows. */
  | { kind: "eyebrow"; text: string }
  | { kind: "para"; text: string }
  | { kind: "facts"; rows: Fact[] }
  /**
   * A figure that deserves its own panel, with its caveat beside it rather
   * than in small print at the foot of the mail. An estimate footnoted three
   * paragraphs below the number is a caveat the reader has already scrolled
   * past by the time it matters.
   */
  | { kind: "highlight"; label: string; value: string; caveat?: string }
  /**
   * "What happens next", numbered. Replaces the vaguest sentence a
   * transactional email can carry — "someone will be in touch shortly" — with
   * the actual sequence, so the reader knows what they are waiting for.
   */
  | { kind: "steps"; title: string; items: string[] }
  /** Quieter secondary text — reasons, caveats, small print. */
  | { kind: "note"; text: string };

/** Who the email is from, and how to reach them. Built by `config.signature()`. */
export type Signature = { from: string; contacts: string[] };

/** The single button at the bottom. `path` is site-relative. */
export type Cta = { label: string; path: string };

// --- formatters ------------------------------------------------------------
// All return `string | null`. Null propagates to an omitted row; it never
// becomes an empty string in the middle of a sentence.

function parseDate(iso: unknown): Date | null {
  if (typeof iso !== "string" || !iso.trim()) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Cents → "$340", or "$412.50" when there are cents to show.
 *
 * Matches `formatAud`, which is what every figure on the site renders through.
 * The email used to force two decimals, so the same job was "$290.00 – $390.00"
 * in the inbox and "$290 – $390" on the page — and trailing zeroes make an
 * indicative estimate read like a settled invoice.
 *
 * Rejects NaN/Infinity, which would render "$NaN".
 */
export function money(cents: number | null | undefined): string | null {
  if (typeof cents !== "number" || !Number.isFinite(cents)) return null;
  const whole = cents % 100 === 0;
  return `$${(cents / 100).toLocaleString("en-AU", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** A quoted range → "$280 – $400". Null unless both ends are real. */
export function moneyRange(
  lowCents: number | null | undefined,
  highCents: number | null | undefined
): string | null {
  const low = money(lowCents);
  const high = money(highCents);
  if (!low || !high) return null;
  return low === high ? low : `${low} – ${high}`;
}

/**
 * "0469361869" → "0469 361 869".
 *
 * A ten-digit run is hard to read back correctly off a screen, and this number
 * is the one channel that reaches a human. Left alone if it isn't a plain
 * ten-digit mobile — a landline or an already-spaced number is returned as-is
 * rather than regrouped into something wrong.
 */
export function formatPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!/^04\d{8}$/.test(digits)) return raw;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

/** ISO → "Friday", for referring to a slot without repeating the full window. */
export function weekdayOf(iso: unknown): string | null {
  const d = parseDate(iso);
  return d ? formatInTimeZone(d, BUSINESS_TIME_ZONE, "EEEE") : null;
}

/** ISO → "Tuesday 19 Aug, 9:00am" in Melbourne time. */
export function dateTime(iso: unknown): string | null {
  const d = parseDate(iso);
  if (!d) return null;
  return formatInTimeZone(d, BUSINESS_TIME_ZONE, "EEEE d MMM, h:mmaaa");
}

/** ISO pair → "Tuesday 19 Aug, 9:00am – 11:00am". Degrades to the start alone. */
export function slotWindow(startIso: unknown, endIso?: unknown): string | null {
  const start = parseDate(startIso);
  if (!start) return null;
  const startText = formatInTimeZone(start, BUSINESS_TIME_ZONE, "EEEE d MMM, h:mmaaa");
  const end = parseDate(endIso);
  if (!end) return startText;
  return `${startText} – ${formatInTimeZone(end, BUSINESS_TIME_ZONE, "h:mmaaa")}`;
}

// --- rendering -------------------------------------------------------------

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Escape interpolated values. Service names, customer names and reschedule
 * notes all reach templates from the database; an unescaped `&` in a business
 * name is enough to corrupt the markup.
 */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
}

/** Drop unknown rows, so a facts block never renders a dangling label. */
const knownRows = (rows: Fact[]) =>
  rows.filter((r): r is Fact & { value: string } => Boolean(r.value?.trim()));

function htmlBlock(block: Block): string {
  switch (block.kind) {
    case "heading":
      return `<h1 style="margin:0 0 12px;font-size:21px;font-weight:600;letter-spacing:-0.01em;color:#1c1917">${escapeHtml(block.text)}</h1>`;
    case "eyebrow":
      return `<p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#a07d28">${escapeHtml(block.text)}</p>`;
    case "para":
      return `<p style="margin:0 0 12px">${escapeHtml(block.text)}</p>`;
    case "note":
      return `<p style="margin:0 0 12px;font-size:13px;color:#78716c">${escapeHtml(block.text)}</p>`;
    case "highlight":
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;margin:4px 0 16px;background:#fbf7ec;border:1px solid #efe6d0;border-radius:12px">
        <tr>
          <td style="padding:14px 16px;vertical-align:middle">
            <div style="font-size:13px;color:#8a7a3f">${escapeHtml(block.label)}</div>
            <div style="font-size:23px;font-weight:700;color:#1c1917;margin-top:2px">${escapeHtml(block.value)}</div>
          </td>
          ${
            block.caveat
              ? `<td align="right" style="padding:14px 16px 14px 8px;vertical-align:middle;font-size:12px;line-height:1.45;color:#8a7a3f;width:44%">${escapeHtml(block.caveat)}</td>`
              : ""
          }
        </tr>
      </table>`;
    case "steps": {
      const items = block.items.filter((i) => i?.trim());
      if (!items.length) return "";
      // Numbers are drawn as a table cell rather than an <ol>: Outlook resets
      // list styling unpredictably, and a numbered list that loses its numbers
      // reads as three unconnected sentences.
      const rows = items
        .map(
          (item, i) =>
            `<tr>
              <td valign="top" style="width:26px;padding:0 6px 12px 0">
                <div style="width:20px;height:20px;border-radius:10px;background:#1c1917;color:#fbf7ec;font-size:11px;font-weight:700;text-align:center;line-height:20px">${i + 1}</div>
              </td>
              <td style="padding:0 0 12px;font-size:14px;line-height:1.5;color:#44403c">${escapeHtml(item)}</td>
            </tr>`
        )
        .join("");
      return `<p style="margin:16px 0 12px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#78716c">${escapeHtml(block.title)}</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;margin:0 0 8px">${rows}</table>`;
    }
    case "facts": {
      const rows = knownRows(block.rows);
      if (!rows.length) return "";
      const cells = rows
        .map(
          (r) =>
            `<tr><td style="padding:9px 12px 9px 0;border-bottom:1px solid #f0efec;color:#78716c;font-size:13px;vertical-align:top;white-space:nowrap">${escapeHtml(r.label)}</td>` +
            `<td style="padding:9px 0;border-bottom:1px solid #f0efec;color:#1c1917;font-size:14px;font-weight:600;vertical-align:top">${escapeHtml(r.value)}</td></tr>`
        )
        .join("");
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;margin:4px 0 16px">${cells}</table>`;
    }
  }
}

function textBlock(block: Block): string | null {
  switch (block.kind) {
    case "heading":
      return `${block.text}\n${"=".repeat(block.text.length)}`;
    case "eyebrow":
      return block.text.toUpperCase();
    case "para":
    case "note":
      return block.text;
    case "facts": {
      const rows = knownRows(block.rows);
      if (!rows.length) return null;
      return rows.map((r) => `${r.label}: ${r.value}`).join("\n");
    }
    case "highlight":
      return `${block.label}: ${block.value}${block.caveat ? `\n(${block.caveat})` : ""}`;
    case "steps": {
      const items = block.items.filter((i) => i?.trim());
      if (!items.length) return null;
      return `${block.title.toUpperCase()}\n${items.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
    }
  }
}

/**
 * Inbox-preview text. Without one, clients scrape the first body text — which
 * for a table-based layout is often the brand name repeated back.
 */
function preheaderHtml(text: string): string {
  // The entity run stops Gmail appending body text after the preheader.
  const pad = "&#847;&zwnj;&nbsp;".repeat(40);
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;height:0;width:0">${escapeHtml(text)}${pad}</div>`;
}

/**
 * Sign-off block, shown on customer mail only.
 *
 * A transactional email that ends at a button reads like it came from a
 * system. Naming the sender and printing the phone number turns the same
 * message into correspondence someone can reply to.
 */
function signatureHtml(sig: Signature): string {
  const contacts = sig.contacts.filter(Boolean).map(escapeHtml).join(" &middot; ");
  return `<div style="margin-top:20px;padding-top:16px;border-top:1px solid #f0efec">
      <p style="margin:0 0 2px;color:#78716c;font-size:14px">Kind regards,</p>
      <p style="margin:0;font-weight:600;font-size:14px;color:#1c1917">${escapeHtml(sig.from)}</p>
      <p style="margin:2px 0 0;color:#78716c;font-size:13px">${contacts}</p>
    </div>`;
}

export function renderHtml(
  blocks: Block[],
  options: { preheader: string; cta: Cta; signature?: Signature }
): string {
  const { preheader, cta, signature } = options;
  const inner = blocks.map(htmlBlock).join("");
  const footerContact = BUSINESS.email ? ` · ${escapeHtml(BUSINESS.email)}` : "";
  // Australian Spam Act sender identification: name the sender and give a way
  // to reach them. Legal entity and ABN appear once `lib/business.ts` is
  // filled in; until then the trading name and service area are what we have.
  const legal = BUSINESS.legalName
    ? `${escapeHtml(BUSINESS.legalName)}${BUSINESS.abn ? ` · ABN ${escapeHtml(BUSINESS.abn)}` : ""}`
    : escapeHtml(BRAND.name);

  return `<!doctype html><html lang="en"><body style="margin:0;background:#f5f3ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1c1917">
    ${preheaderHtml(preheader)}
    <div style="max-width:520px;margin:0 auto;padding:32px 24px">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td style="padding-right:10px;vertical-align:middle"><img src="${SITE_ORIGIN}${BRAND.mark.src}" width="56" height="44" alt="" style="display:block;border:0" /></td>
        <td style="vertical-align:middle;font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#1c1917">${escapeHtml(BRAND.name)}</td>
      </tr></table>
      <div style="background:#fff;border:1px solid #e7e5e4;border-radius:16px;padding:24px;margin-top:16px;line-height:1.55;font-size:15px">
        ${inner}
        <p style="margin:20px 0 0"><a href="${SITE_ORIGIN}${cta.path}" style="display:inline-block;background:#1c1917;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">${escapeHtml(cta.label)}</a></p>
        ${signature ? signatureHtml(signature) : ""}
      </div>
      <p style="color:#a8a29e;font-size:12px;margin-top:16px;line-height:1.5">${legal} · Servicing ${escapeHtml(BUSINESS.serviceArea)}${footerContact}</p>
    </div>
  </body></html>`;
}

export function renderText(
  blocks: Block[],
  options: { cta: Cta; signature?: Signature }
): string {
  const body = blocks
    .map(textBlock)
    .filter((b): b is string => b !== null && b !== "")
    .join("\n\n");
  const sig = options.signature
    ? `\n\nKind regards,\n${options.signature.from}\n${options.signature.contacts.filter(Boolean).join(" · ")}`
    : "";
  const legal = BUSINESS.legalName
    ? `${BUSINESS.legalName}${BUSINESS.abn ? ` · ABN ${BUSINESS.abn}` : ""}`
    : BRAND.name;
  const contact = BUSINESS.email ? ` · ${BUSINESS.email}` : "";
  return `${body}\n\n${options.cta.label}: ${SITE_ORIGIN}${options.cta.path}${sig}\n\n—\n${legal} · Servicing ${BUSINESS.serviceArea}${contact}`;
}
