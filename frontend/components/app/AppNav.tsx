"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FileText, Users, Workflow, type LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/ui";

const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/forms", label: "Forms", icon: FileText },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/automations", label: "Automations", icon: Workflow },
  { href: "/insights", label: "Insights", icon: BarChart3 },
];

/** Section tabs under the top bar. */
export function AppNav() {
  const path = usePathname();
  return (
    <nav aria-label="Sections" className="mx-auto mt-4 w-full max-w-[1400px] px-4 md:px-6">
      <ul className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-white px-3">
        {TABS.map((t) => {
          const on = path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={on ? "page" : undefined}
                className={cn("flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3.5 text-[14px] font-medium", on ? "border-plum-600 text-plum-600" : "border-transparent text-ink/65 hover:text-ink")}>
                <t.icon size={16} /> {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
