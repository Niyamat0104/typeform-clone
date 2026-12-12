"use client";

import Link from "next/link";
import { Bell, LayoutGrid, Settings, Users, Workflow } from "lucide-react";
import type { Form } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Chip, Toggle } from "@/components/ui/ui";

interface Props { form: Form; update: (fn: (f: Form) => void) => void }

function Card({ icon: Icon, title, badge, children }: { icon: typeof Users; title: string; badge?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <Icon size={22} className="text-ink/70" />
      <h3 className="mt-3 flex items-center gap-2 text-[16px]">{title}{badge}</h3>
      <div className="mt-2 text-[14px] text-ink/60">{children}</div>
    </section>
  );
}

const linkBtn = "mt-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink/70 hover:bg-lilac";

/** Right column of the Workflow tab: where responses go once someone submits. */
export function ActionsPanel({ form, update }: Props) {
  const automations = useStore((s) => s.automations).filter((a) => a.formId === form.id);
  const connected = Object.keys(form.integrations ?? {}).length;
  const sync = form.settings.syncContacts !== false;
  return (
    <aside aria-label="Actions" className="flex min-h-0 w-full shrink-0 flex-col overflow-hidden rounded-2xl bg-paper md:w-[330px]">
      <h2 className="px-5 py-4 text-[16px]">Actions</h2>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-3">
        <Card icon={LayoutGrid} title="Connect">
          <p>{connected ? `${connected} integration${connected > 1 ? "s" : ""} connected.` : "Send responses to your other apps."}</p>
          <Link href={`/forms/${form.id}/connect`} aria-label="Open integrations" className={linkBtn}><SettingsIcon /></Link>
        </Card>
        <Card icon={Workflow} title="Automations" badge={<Chip tone="plum">New</Chip>}>
          <p>{automations.length ? `${automations.length} automation${automations.length > 1 ? "s" : ""} on this form.` : "Activate automations based on submissions to this form."}</p>
          <Link href="/automations" aria-label="Open automations" className={linkBtn}><SettingsIcon /></Link>
        </Card>
        <Card icon={Bell} title="Completion reminder" badge={<Chip>Soon</Chip>}>
          <p>Get more responses by reminding people to finish your form.</p>
        </Card>
        <Card icon={Users} title="Contacts">
          <p>Map form responses to create or update your contacts.</p>
          <div className="mt-3"><Toggle label="Sync to contacts" checked={sync} onChange={(v) => update((f) => { f.settings.syncContacts = v; })} /></div>
          <Link href="/contacts" aria-label="Open contacts" className={linkBtn}><SettingsIcon /></Link>
        </Card>
      </div>
    </aside>
  );
}

const SettingsIcon = () => <Settings size={16} />;
