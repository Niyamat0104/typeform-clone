"use client";

import { useState } from "react";
import { Download, Search, Trash2, Users, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useLive } from "@/lib/useSession";
import { Button, Chip, Empty, cn, inputCls } from "@/components/ui/ui";

export default function Contacts() {
  const { contacts, forms, updateContact, deleteContact } = useStore();
  useLive();
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<Record<string, string>>({});
  const list = contacts.filter((c) => (c.email + c.name + c.company + c.tags.join(" ")).toLowerCase().includes(q.toLowerCase()));
  const exportCsv = () => {
    const rows = [["Name", "Email", "Phone", "Company", "Form", "Tags", "Added"], ...list.map((c) => [c.name, c.email, c.phone ?? "", c.company ?? "", forms.find((f) => f.id === c.formId)?.title ?? "", c.tags.join(";"), new Date(c.createdAt).toISOString()])];
    const blob = new Blob([rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "contacts.csv"; a.click();
  };
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-[28px] font-bold">Contacts</h1><p className="text-[14px] text-ink/55">Everyone who left an email or contact details, collected automatically from your forms.</p></div>
        <Button variant="secondary" onClick={exportCsv} disabled={!list.length}><Download size={15} /> Export CSV</Button>
      </div>
      <div className="relative mt-6 max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" /><input className={cn(inputCls, "pl-9")} placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="mt-6">
        {list.length === 0 ? (
          <Empty icon={<Users size={34} />} title="No contacts yet">Contacts appear here when someone submits a form that asks for an email or contact info.</Empty>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[720px] text-left text-[14px]">
              <thead className="bg-lilac/60 text-[11px] uppercase tracking-wide text-ink/50"><tr>{["Contact", "Phone", "Company", "Source form", "Tags", ""].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} className="border-t border-line align-top">
                    <td className="px-4 py-3"><p className="font-medium">{c.name || "–"}</p><p className="text-[13px] text-ink/55">{c.email}</p></td>
                    <td className="px-4 py-3 text-ink/70">{c.phone || "–"}</td>
                    <td className="px-4 py-3 text-ink/70">{c.company || "–"}</td>
                    <td className="px-4 py-3 text-ink/70">{forms.find((f) => f.id === c.formId)?.title ?? "(deleted)"}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {c.tags.map((t) => <Chip key={t} tone="plum">{t}<button aria-label={`Remove tag ${t}`} className="ml-1" onClick={() => updateContact(c.id, { tags: c.tags.filter((x) => x !== t) })}><X size={11} /></button></Chip>)}
                        <input aria-label="Add tag" placeholder="+ tag" value={tag[c.id] ?? ""} onChange={(e) => setTag((t) => ({ ...t, [c.id]: e.target.value }))}
                          onKeyDown={(e) => { const v = (tag[c.id] ?? "").trim(); if (e.key === "Enter" && v && !c.tags.includes(v)) { updateContact(c.id, { tags: [...c.tags, v] }); setTag((t) => ({ ...t, [c.id]: "" })); } }}
                          className="w-16 rounded bg-transparent px-1 py-0.5 text-[12px] outline-none placeholder:text-ink/35 focus:bg-lilac" />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right"><button aria-label={`Delete ${c.email}`} onClick={() => deleteContact(c.id)} className="text-ink/40 hover:text-red-600"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
