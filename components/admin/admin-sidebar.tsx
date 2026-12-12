"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Calendar,
  CalendarCheck,
  ExternalLink,
  FileText,
  GalleryHorizontalEnd,
  Images,
  LayoutDashboard,
  LayoutPanelTop,
  LogOut,
  Palette,
  Receipt,
  Settings,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { navigateAfterAuth } from "@/lib/auth/navigate";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string; icon: LucideIcon };

/**
 * Every admin route, grouped by what the owner is doing. Adding a page under
 * app/(admin)/admin/(dashboard) means adding it here too — nothing else links
 * to most of them.
 */
const sections: { title: string; links: NavLink[] }[] = [
  {
    title: "Overview",
    links: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Jobs",
    links: [
      { href: "/admin/quotes", label: "Quotes", icon: FileText },
      { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
      { href: "/admin/calendar", label: "Calendar", icon: Calendar },
      { href: "/admin/invoices", label: "Invoices", icon: Receipt },
      { href: "/admin/customers", label: "Customers", icon: Users },
    ],
  },
  {
    title: "Website",
    links: [
      { href: "/admin/services", label: "Services & pricing", icon: Wrench },
      { href: "/admin/gallery", label: "Gallery", icon: Images },
      { href: "/admin/hero", label: "Hero slideshow", icon: GalleryHorizontalEnd },
      { href: "/admin/showcase", label: "Homepage showcase", icon: LayoutPanelTop },
      { href: "/admin/settings/theme", label: "Website theme", icon: Palette },
    ],
  },
  {
    title: "Account",
    links: [{ href: "/admin/settings", label: "Settings & security", icon: Settings }],
  },
];

const allHrefs = sections.flatMap((s) => s.links.map((l) => l.href));

/** The most specific link matching the path — /admin/settings/theme lights
 *  "Website theme", not "Settings"; /admin/quotes/123 lights "Quotes". */
function activeHref(pathname: string): string | undefined {
  return allHrefs
    .filter((h) => pathname === h || (h !== "/admin" && pathname.startsWith(`${h}/`)))
    .sort((a, b) => b.length - a.length)[0];
}

export function AdminSidebar() {
  const pathname = usePathname();
  const active = activeHref(pathname);
  const [pending, startTransition] = useTransition();

  function signOut() {
    startTransition(async () => {
      await createClient().auth.signOut();
      navigateAfterAuth("/admin/login");
    });
  }

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto p-3" aria-label="Admin">
      {sections.map((section) => (
        <div key={section.title}>
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/45">
            {section.title}
          </p>
          <div className="space-y-0.5">
            {section.links.map((link) => {
              const isActive = link.href === active;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <link.icon className="size-4" />
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}

      <div className="space-y-0.5 border-t pt-4">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <ExternalLink className="size-4" />
          View website
        </Link>
        <button
          type="button"
          onClick={signOut}
          disabled={pending}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground disabled:opacity-60"
        >
          <LogOut className="size-4" />
          {pending ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </nav>
  );
}
