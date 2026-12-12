import Link from "next/link";
import {
  BarChart3,
  Calendar,
  CalendarCheck,
  FileText,
  GalleryHorizontalEnd,
  Images,
  LayoutDashboard,
  LayoutPanelTop,
  Receipt,
  Settings,
  Users,
  Wrench,
} from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { Logo } from "@/components/site/logo";
import { NoTrackFlag } from "@/components/admin/no-track-flag";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const sidebarLinks = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/quotes", label: "Quotes", icon: FileText },
  { href: "/admin/calendar", label: "Calendar", icon: Calendar },
  { href: "/admin/services", label: "Services", icon: Wrench },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/hero", label: "Hero slideshow", icon: GalleryHorizontalEnd },
  { href: "/admin/showcase", label: "Homepage showcase", icon: LayoutPanelTop },
  { href: "/admin/invoices", label: "Invoices", icon: Receipt },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
        <div className="flex h-16 items-center gap-2 border-b px-4">
          <Logo size="sm" wordmark="plain" suffix="Admin" />
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {sidebarLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <link.icon className="size-4" />
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
      <Toaster richColors position="top-right" />
      <NoTrackFlag />
    </div>
  );
}
