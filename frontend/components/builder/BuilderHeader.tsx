"use client";

import Link from "next/link";
import { Check, ChevronRight, FileText, Link2, Share2 } from "lucide-react";
import type { Form } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Chip, cn } from "@/components/ui/ui";
import { SaveIndicator } from "@/components/app/SyncStatus";

interface Props {
  id: string;
  form: Form;
  update: (fn: (f: Form) => void) => void;
  /** last URL segment: create | workflow | connect | share | results */
  active: string;
  copied: boolean;
  onCopy: () => void;
  onShare: () => void;
}

const TAB_CLS = "flex h-full items-center border-b-2 px-4 text-[14px] font-medium";

/** Builder top bar: breadcrumb, tabs, and share / plans / account on the right. */
export function BuilderHeader({ id, form, update, active, copied, onCopy, onShare }: Props) {
  const user = useStore((s) => s.user);
  const published = form.status === "published";
  const tabs = [
    { key: "create", label: "Content" },
    { key: "workflow", label: "Workflow" },
    { key: "connect", label: "Connect" },
    ...(published ? [{ key: "results", label: "Results" }] : []),
  ];
  const initials = (user?.name ?? "").split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <header className="relative z-40 grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-line bg-surface px-3 md:px-4">
      <div className="flex min-w-0 items-center gap-1">
        <Link href="/forms" aria-label="Back to forms" className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[14px] text-ink/70 hover:bg-lilac"><FileText size={16} /><span className="hidden md:inline">Forms</span></Link>
        <ChevronRight size={14} className="shrink-0 text-ink/35" />
        <input aria-label="Form name" value={form.title} onChange={(e) => update((f) => { f.title = e.target.value; })}
          className="min-w-0 max-w-[240px] truncate rounded-md bg-transparent px-2 py-1 text-[15px] font-semibold outline-none hover:bg-lilac focus:bg-lilac" />
        <Chip tone={published ? "green" : "gray"}>{published ? "Published" : "Draft"}</Chip>
      </div>

      <nav aria-label="Builder sections" className="flex h-full items-stretch">
        {tabs.map((t) => (
          <Link key={t.key} href={`/forms/${id}/${t.key}`} className={cn(TAB_CLS, active === t.key ? "border-plum-600 text-plum-600" : "border-transparent text-ink/60 hover:text-ink")}>{t.label}</Link>
        ))}
      </nav>

      <div className="flex items-center justify-end gap-2">
        <SaveIndicator />
        {published && (
          <button onClick={onCopy} title="Copy public link" aria-label="Copy public link" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-ink/70 hover:bg-lilac">
            {copied ? <Check size={16} className="text-emerald-600" /> : <Link2 size={16} />}<span className="hidden lg:inline">{copied ? "Copied" : "Public link"}</span>
          </button>
        )}
        <button onClick={onShare} className={cn("flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-medium hover:bg-lilac", active === "share" ? "border-plum-600 text-plum-600" : "border-line")}><Share2 size={14} /> <span>Share</span></button>
        <Link href="/settings/organization#plans" className="hidden rounded-lg bg-plum-600 px-3.5 py-1.5 text-[13px] font-medium text-white hover:opacity-90 md:block">View plans</Link>
        <Link href="/settings/account" aria-label="Account settings" className="flex h-8 w-8 items-center justify-center rounded-full bg-lilac text-[12px] font-semibold text-plum-600">{initials}</Link>
      </div>
    </header>
  );
}
