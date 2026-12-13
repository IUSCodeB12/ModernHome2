import { Toaster } from "@/components/ui/sonner";
import { Logo } from "@/components/site/logo";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { NoTrackFlag } from "@/components/admin/no-track-flag";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AdminMobileNav />
      {/* Desktop: sticky so the full menu stays reachable on long pages. */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <Logo size="sm" wordmark="plain" suffix="Admin" />
        </div>
        <AdminSidebar />
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      <Toaster richColors position="top-right" />
      <NoTrackFlag />
    </div>
  );
}
