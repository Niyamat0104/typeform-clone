"use client";

import { useState } from "react";
import { Plug, Search } from "lucide-react";
import { useForm } from "@/lib/useForm";
import { useStore } from "@/lib/store";
import { useLive } from "@/lib/useSession";
import { Button, Chip, Modal, Label, cn, inputCls } from "@/components/ui/ui";

interface Integration { id: string; name: string; cat: string; blurb: string; color: string; fields: { key: string; label: string; ph: string }[] }

const INTEGRATIONS: Integration[] = [
  { id: "webhooks", name: "Webhooks", cat: "Developer", blurb: "POST every new response as JSON to your URL.", color: "#262026", fields: [{ key: "url", label: "Webhook URL", ph: "https://example.com/hook" }] },
  { id: "sheets", name: "Google Sheets", cat: "Data", blurb: "Add each response as a new row.", color: "#1e8e3e", fields: [{ key: "target", label: "Spreadsheet name", ph: "Leads 2026" }] },
  { id: "slack", name: "Slack", cat: "Notifications", blurb: "Post a message in a channel for every response.", color: "#4a154b", fields: [{ key: "target", label: "Channel", ph: "#leads" }] },
  { id: "zapier", name: "Zapier", cat: "Automation", blurb: "Send responses into 5,000+ apps.", color: "#ff4a00", fields: [{ key: "target", label: "Zap name", ph: "New lead → CRM" }] },
  { id: "hubspot", name: "HubSpot", cat: "CRM", blurb: "Create contacts and deals from answers.", color: "#ff7a59", fields: [{ key: "target", label: "Portal ID", ph: "12345678" }] },
  { id: "mailchimp", name: "Mailchimp", cat: "Email", blurb: "Add respondents to an audience.", color: "#d9a900", fields: [{ key: "target", label: "Audience", ph: "Newsletter" }] },
  { id: "calendly", name: "Calendly", cat: "Scheduling", blurb: "Book meetings; set the link on a Scheduler question.", color: "#006bff", fields: [{ key: "target", label: "Calendly link", ph: "https://calendly.com/you" }] },
  { id: "notion", name: "Notion", cat: "Data", blurb: "Save responses to a Notion database.", color: "#111", fields: [{ key: "target", label: "Database", ph: "Responses" }] },
  { id: "gmail", name: "Gmail", cat: "Email", blurb: "Email a copy of each response.", color: "#ea4335", fields: [{ key: "target", label: "Send to", ph: "you@company.com" }] },
  { id: "stripe", name: "Stripe", cat: "Payments", blurb: "Collect payments inside your form.", color: "#635bff", fields: [{ key: "target", label: "Account", ph: "acct_…" }] },
];

export function ConnectTab({ id }: { id: string }) {
  const { form, update } = useForm(id);
  useLive();
  const activity = useStore((s) => s.activity);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Integration | null>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  if (!form) return null;
  const list = INTEGRATIONS.filter((i) => (i.name + i.cat + i.blurb).toLowerCase().includes(q.toLowerCase()));
  const mine = activity.filter((a) => a.formId === id).slice(0, 8);

  return (
    <div className="h-full overflow-y-auto bg-paper px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-[26px] font-bold">Connect</h1>
        <p className="mt-1 max-w-2xl text-ink/60">Send responses to the tools you already use. <b>Webhooks</b> make a real POST request; the other connections are simulated and logged below, since this demo has no third-party OAuth.</p>
        <div className="relative mt-5 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <input className={cn(inputCls, "pl-9")} placeholder="Search integrations" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((i) => {
            const cfg = form.integrations[i.id];
            const on = cfg?.enabled === "true";
            return (
              <div key={i.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl text-[15px] font-bold text-white" style={{ background: i.color }}>{i.name[0]}</span>
                  <div className="min-w-0 flex-1"><h3 className="font-semibold">{i.name}</h3><p className="text-[12px] text-ink/50">{i.cat}</p></div>
                  {on && <Chip tone="green">Connected</Chip>}
                </div>
                <p className="mt-3 flex-1 text-[14px] text-ink/65">{i.blurb}</p>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant={on ? "secondary" : "primary"} onClick={() => { setVals(cfg ?? {}); setOpen(i); }}>{on ? "Settings" : "Connect"}</Button>
                  {on && <Button size="sm" variant="ghost" onClick={() => update((f) => { delete f.integrations[i.id]; })}>Disconnect</Button>}
                </div>
              </div>
            );
          })}
        </div>

        <h2 className="mb-3 mt-10 flex items-center gap-2 text-[16px] font-semibold"><Plug size={16} /> Recent activity</h2>
        {mine.length === 0 ? <p className="text-[14px] text-ink/50">Nothing yet. Activity appears here when connected responses come in.</p> : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {mine.map((a) => <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]"><span><b className="capitalize">{a.integration}</b> · {a.note}</span><span className="shrink-0 text-ink/45">{new Date(a.at).toLocaleString()}</span></li>)}
          </ul>
        )}
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `Connect ${open.name}` : ""} width="max-w-md"
        footer={<><Button variant="secondary" onClick={() => setOpen(null)}>Cancel</Button>
          <Button onClick={() => { if (open) update((f) => { f.integrations[open.id] = { ...vals, enabled: "true" }; }); setOpen(null); }}>Save connection</Button></>}>
        {open && (
          <div className="space-y-4">
            <p className="text-[14px] text-ink/65">{open.blurb}</p>
            {open.fields.map((fl) => (
              <div key={fl.key}><Label>{fl.label}</Label><input className={inputCls} value={vals[fl.key] ?? ""} placeholder={fl.ph} onChange={(e) => setVals((v) => ({ ...v, [fl.key]: e.target.value }))} /></div>
            ))}
            {open.id !== "webhooks" && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">Demo connection: new responses are recorded in the activity log rather than delivered to {open.name}.</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
