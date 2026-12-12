"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FileText, FlaskConical, LayoutTemplate, Users, Workflow, type LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/ui";

const TABS: { href: string; label: string; icon: LucideIcon; gap?: boolean }[] = [
  { href: "/forms", label: "Forms", icon: FileText },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/automations", label: "Automations", icon: Workflow },
  { href: "/insights", label: "Insights", icon: BarChart3 },
  { href: "/pages", label: "Pages", icon: LayoutTemplate },
  { href: "/research", label: "Research Flow", icon: FlaskConical, gap: true },
];

/** Section tabs under the top bar. */
export function AppNav() {
  const path = usePathname();
  return (
    <nav aria-label="Sections" className="mx-auto w-full max-w-[1800px] px-4 md:px-5">
      <ul className="flex gap-1 overflow-x-auto rounded-t-2xl bg-paper px-3">
        {TABS.map((t) => {
          const on = path.startsWith(t.href);
          return (
            <li key={t.href} className={cn(t.gap && "ml-4 border-l border-line pl-4")}>
              <Link href={t.href} aria-current={on ? "page" : undefined}
                className={cn("flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-4 text-[14px] font-medium", on ? "border-ink text-ink" : "border-transparent text-ink/65 hover:text-ink")}>
                <t.icon size={17} /> {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
