"use client";

import Link from "next/link";
import { ChevronRight, FileText } from "lucide-react";
import { useStore } from "@/lib/store";

/** Minimal header for the "create a form" start screen: breadcrumb on the left, account on the right. */
export function StartHeader() {
  const user = useStore((s) => s.user);
  const initials = (user?.name ?? "").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <header className="flex h-16 shrink-0 items-center justify-between px-4 md:px-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[15px]">
        <Link href="/forms" className="flex items-center gap-2 text-ink/65 hover:text-ink"><FileText size={17} /> Forms</Link>
        <ChevronRight size={14} className="text-ink/40" />
        <span className="font-medium">New form</span>
      </nav>
      <Link href="/settings/account" aria-label="Account settings" className="flex h-9 w-9 items-center justify-center rounded-full bg-orchid text-[13px] font-semibold text-aubergine">{initials}</Link>
    </header>
  );
}
