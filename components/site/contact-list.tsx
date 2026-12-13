import { Phone } from "lucide-react";
import { BUSINESS, CONTACT_LEAD, telHref } from "@/lib/business";
import { cn } from "@/lib/utils";

/**
 * The regional contact list with its lead-in sentence. One component so the
 * footer, legal pages and portal can't drift apart — the numbers live only in
 * lib/business.ts.
 */
export function ContactList({
  className,
  showLead = true,
}: {
  className?: string;
  showLead?: boolean;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {showLead && <p>{CONTACT_LEAD}</p>}
      <ul className="space-y-1.5">
        {BUSINESS.contacts.map((c) => (
          <li key={c.phone} className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium text-foreground">
              {c.name} <span className="text-muted-foreground">({c.region})</span>
            </span>
            <a
              href={telHref(c.phone)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums transition-colors hover:text-brand"
            >
              <Phone className="size-3.5" aria-hidden />
              {c.phone}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
