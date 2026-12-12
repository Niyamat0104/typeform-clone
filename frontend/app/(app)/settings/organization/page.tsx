"use client";

import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button, Chip, Label, cn, fileToDataUrl, inputCls } from "@/components/ui/ui";
import { FONTS } from "@/lib/questionTypes";
import { uid } from "@/lib/id";
import type { Plan } from "@/lib/types";

const PLANS: { id: Plan; name: string; price: string; perks: string[] }[] = [
  { id: "free", name: "Free", price: "$0", perks: ["10 responses / month", "Formora branding"] },
  { id: "basic", name: "Basic", price: "$29", perks: ["100 responses / month", "Remove branding"] },
  { id: "plus", name: "Plus", price: "$59", perks: ["1,000 responses / month", "Smart Insights", "Brand kit"] },
  { id: "business", name: "Business", price: "$99", perks: ["10,000 responses / month", "Priority support"] },
];

export default function OrgSettings() {
  const { org, updateOrg, setPlan, user } = useStore();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [saved, setSaved] = useState(false);
  const kit = org.brandKit;
  const setKit = (p: Partial<typeof kit>) => updateOrg({ brandKit: { ...kit, ...p } });
  const flash = () => { setSaved(true); setTimeout(() => setSaved(false), 1500); };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div><h1 className="text-[28px] font-bold">Organization settings</h1><p className="text-[14px] text-ink/55">Billing, members and your brand kit.</p></div>

      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="mb-4 text-[17px] font-semibold">General</h2>
        <Label>Organization name</Label>
        <input className={cn(inputCls, "max-w-md")} value={org.name} onChange={(e) => updateOrg({ name: e.target.value })} />
      </section>

      <section id="plans" className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="mb-1 text-[17px] font-semibold">Subscription</h2>
        <p className="mb-4 text-[14px] text-ink/55">Demo billing: choosing a plan unlocks its features instantly, and no card is charged.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => (
            <div key={p.id} className={cn("flex flex-col rounded-xl border p-4", org.plan === p.id ? "border-plum-600 bg-lilac" : "border-line")}>
              <p className="font-semibold">{p.name}</p><p className="text-[22px] font-bold">{p.price}<span className="text-[12px] font-normal text-ink/50">/mo</span></p>
              <ul className="my-3 flex-1 space-y-1 text-[13px] text-ink/65">{p.perks.map((x) => <li key={x}>✓ {x}</li>)}</ul>
              {org.plan === p.id ? <Chip tone="plum">Current plan</Chip> : <Button size="sm" variant="secondary" onClick={() => setPlan(p.id)}>Choose {p.name}</Button>}
            </div>
          ))}
        </div>
        <h3 className="mb-3 mt-6 text-[14px] font-semibold">Billing details</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label>Billing name</Label><input className={inputCls} value={org.billing.name} onChange={(e) => updateOrg({ billing: { ...org.billing, name: e.target.value } })} /></div>
          <div><Label>Billing email</Label><input type="email" className={inputCls} value={org.billing.email} onChange={(e) => updateOrg({ billing: { ...org.billing, email: e.target.value } })} /></div>
          <div className="md:col-span-2"><Label>Address</Label><input className={inputCls} value={org.billing.address} onChange={(e) => updateOrg({ billing: { ...org.billing, address: e.target.value } })} /></div>
        </div>
      </section>

      <section id="members" className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="mb-4 text-[17px] font-semibold">Members</h2>
        <ul className="divide-y divide-line rounded-xl border border-line">
          {org.members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-4 py-2.5 text-[14px]">
              <span className="min-w-0 flex-1 truncate">{m.email}{m.email === user?.email && <span className="ml-2 text-ink/40">(you)</span>}</span>
              <Chip tone={m.role === "owner" ? "plum" : "gray"}>{m.role}</Chip>
              {m.role !== "owner" && <button aria-label={`Remove ${m.email}`} onClick={() => updateOrg({ members: org.members.filter((x) => x.id !== m.id) })} className="text-ink/40 hover:text-red-600"><Trash2 size={15} /></button>}
            </li>
          ))}
        </ul>
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || org.members.some((m) => m.email === email)) return; updateOrg({ members: [...org.members, { id: uid("m"), email, role }] }); setEmail(""); }}>
          <input className={cn(inputCls, "min-w-[220px] flex-1")} type="email" placeholder="teammate@company.com" aria-label="Invite email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <select aria-label="Role" className={cn(inputCls, "w-auto")} value={role} onChange={(e) => setRole(e.target.value as typeof role)}><option value="member">Member</option><option value="admin">Admin</option></select>
          <Button type="submit">Add member</Button>
        </form>
        <p className="mt-2 text-[12px] text-ink/45">No invitation email is sent in this demo.</p>
      </section>

      <section id="brand-kit" className="rounded-2xl border border-line bg-surface p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-[17px] font-semibold">Brand kit</h2>{saved && <span className="flex items-center gap-1 text-[13px] text-emerald-600"><Check size={14} /> Saved</span>}</div>
        <p className="mb-4 text-[14px] text-ink/55">Your team&apos;s colors, font and logo. It shows up as the first theme in every form&apos;s Design panel.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div><Label>Font</Label><select className={inputCls} value={kit.font} onChange={(e) => { setKit({ font: e.target.value }); flash(); }}>{FONTS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}</select></div>
          <div><Label>Logo</Label>{kit.logo ? <div className="flex items-center gap-3"><img src={kit.logo} alt="Brand logo" className="h-10 rounded bg-ink/5 p-1" /><button className="text-[13px] text-red-600" onClick={() => setKit({ logo: undefined })}>Remove</button></div> :
            <label className="block cursor-pointer rounded-lg border border-dashed border-line py-2 text-center text-[13px] text-ink/60 hover:bg-lilac">Upload logo<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setKit({ logo: await fileToDataUrl(f) }); flash(); } catch { alert("Logo must be under 1.5 MB"); } } }} /></label>}</div>
          {([["background", "Background"], ["question", "Questions"], ["answer", "Answers"], ["button", "Buttons"], ["buttonText", "Button text"]] as const).map(([k, l]) => (
            <label key={k} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[14px]">{l}
              <input type="color" aria-label={l} value={kit[k]} onChange={(e) => { setKit({ [k]: e.target.value }); flash(); }} className="h-8 w-10 cursor-pointer rounded border border-line p-0.5" /></label>
          ))}
        </div>
        <div className="mt-5 flex h-28 flex-col justify-center rounded-xl px-6" style={{ background: kit.background, fontFamily: kit.font }}>
          <span className="text-[13px]" style={{ color: kit.answer }}>1 →</span><span className="text-[20px] font-semibold" style={{ color: kit.question }}>Preview of your brand kit</span>
          <span className="mt-2 w-fit rounded-md px-3 py-1 text-[13px]" style={{ background: kit.button, color: kit.buttonText }}>OK ✓</span>
        </div>
      </section>
    </div>
  );
}
