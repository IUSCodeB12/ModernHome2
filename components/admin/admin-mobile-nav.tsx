"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

/**
 * Phone/tablet admin chrome: a slim top bar whose button slides the same
 * sidebar in from the left. Below md the fixed 240px sidebar left a phone
 * about 130px for the actual page.
 */
export function AdminMobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close once the chosen page starts loading.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b bg-sidebar px-3 text-sidebar-foreground md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            aria-label="Open admin menu"
            className="flex size-10 items-center justify-center rounded-lg hover:bg-sidebar-accent"
          >
            <Menu className="size-5" />
          </button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-72 gap-0 bg-sidebar p-0 text-sidebar-foreground"
        >
          <SheetTitle className="flex h-14 shrink-0 items-center border-b px-4">
            <Logo size="sm" wordmark="plain" suffix="Admin" />
          </SheetTitle>
          <AdminSidebar />
        </SheetContent>
      </Sheet>
      <Logo size="sm" wordmark="plain" suffix="Admin" />
    </header>
  );
}
