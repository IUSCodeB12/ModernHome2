/**
 * A short, speakable reference for a job.
 *
 * The acknowledgement email invites the customer to ring us, but gave them
 * nothing to quote when they did — leaving both sides to identify a job by
 * "the TV one, in Hadfield, I think Tuesday?".
 *
 * Derived from the quote request's own UUID rather than a new counter: it needs
 * no column, no sequence and no second source of truth, it is stable for the
 * life of the job, and the tradie can find the job by pasting the reference's
 * digits into the dashboard search, since they are the first characters of the
 * id itself.
 *
 * Deliberately *not* the invoice numbering scheme — that one is designed to
 * conceal a count, which is a different problem. This one only has to be short,
 * unmistakable over a phone line, and traceable.
 *
 * Uppercased and hyphenated for reading aloud: "A-S dash 7 E B 3 1 1".
 */
export function jobReference(quoteRequestId: string): string | null {
  const hex = quoteRequestId.replace(/-/g, "").slice(0, 6).toUpperCase();
  return hex.length === 6 ? `AS-${hex}` : null;
}
