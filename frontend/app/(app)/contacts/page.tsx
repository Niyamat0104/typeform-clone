"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Download, Filter, Search, Trash2, UserPlus, Users, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useLive } from "@/lib/useSession";
import { ApiError } from "@/lib/api";
import { Button, Chip, Label, Modal, cn, inputCls } from "@/components/ui/ui";
import { RailHeading, RailLayout } from "@/components/app/RailLayout";

const blank = { email: "", name: "", phone: "", company: "" };

export default function Contacts() {
  const { contacts, forms, addContact, updateContact, deleteContact } = useStore();
  useLive();
  const [q, setQ] = useState("");
  const [formFilter, setFormFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(blank);
  const [err, setErr] = useState("");
  const [tag, setTag] = useState<Record<string, string>>({});

  const allTags = useMemo(() => [...new Set(contacts.flatMap((c) => c.tags))].sort(), [contacts]);
  const list = contacts.filter((c) =>
    (c.email + c.name + c.company + c.tags.join(" ")).toLowerCase().includes(q.toLowerCase()) &&
    (!formFilter || c.formId === formFilter) && (!tagFilter || c.tags.includes(tagFilter)));
  const filtered = !!(formFilter || tagFilter);

  const exportCsv = () => {
    const rows = [["Name", "Email", "Phone", "Company", "Form", "Tags", "Added"], ...list.map((c) => [c.name, c.email, c.phone ?? "", c.company ?? "", forms.find((f) => f.id === c.formId)?.title ?? "", c.tags.join(";"), new Date(c.createdAt).toISOString()])];
    const blob = new Blob([rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "contacts.csv"; a.click();
  };
  const save = async () => {
    setErr("");
    try { await addContact({ email: draft.email.trim(), name: draft.name, phone: draft.phone, company: draft.company }); setAdding(false); setDraft(blank); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Couldn't add the contact"); }
  };

  const rail = (
    <>
      <Button className="w-full" variant="secondary" onClick={() => { setDraft(blank); setErr(""); setAdding(true); }}><UserPlus size={16} /> Add contact</Button>
      <div className="mt-5"><RailHeading>Contact lists</RailHeading></div>
      <ul><li><span className="flex items-center justify-between rounded-lg bg-lilac px-3 py-2.5 text-[14px] font-medium text-plum-600"><span className="flex items-center gap-2"><Users size={15} /> All contacts</span><span>{contacts.length}</span></span></li></ul>
    </>
  );

  return (
    <RailLayout rail={rail}>
      <h1 className="text-[26px] font-bold">All contacts</h1>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" /><input className={cn(inputCls, "pl-9")} placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="relative">
          <button onClick={() => setFilterOpen((v) => !v)} aria-expanded={filterOpen} className={cn("flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[14px] hover:bg-lilac", filtered && "border-plum-500 text-plum-600")}><Filter size={15} /> Filter{filtered && " •"}</button>
          {filterOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setFilterOpen(false)} />
              <div className="absolute left-0 z-40 mt-2 w-72 space-y-3 rounded-xl bg-surface p-4 shadow-xl ring-1 ring-black/5">
                <div><Label>Source form</Label><select aria-label="Filter by form" className={inputCls} value={formFilter} onChange={(e) => setFormFilter(e.target.value)}><option value="">Any form</option>{forms.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}</select></div>
                <div><Label>Tag</Label><select aria-label="Filter by tag" className={inputCls} value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}><option value="">Any tag</option>{allTags.map((t) => <option key={t}>{t}</option>)}</select></div>
                {filtered && <button onClick={() => { setFormFilter(""); setTagFilter(""); }} className="text-[13px] text-plum-600 underline">Clear filters</button>}
              </div>
            </>
          )}
        </div>
        <div className="relative ml-auto">
          <Button onClick={() => setActionsOpen((v) => !v)} aria-expanded={actionsOpen}>Actions <ChevronDown size={15} /></Button>
          {actionsOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setActionsOpen(false)} />
              <div className="absolute right-0 z-40 mt-2 w-48 overflow-hidden rounded-xl bg-surface py-1 text-[14px] shadow-xl ring-1 ring-black/5" onClick={() => setActionsOpen(false)}>
                <button disabled={!list.length} onClick={exportCsv} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-lilac disabled:opacity-40"><Download size={14} /> Export CSV</button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-5">
        {list.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            <Users size={34} className="text-plum-600" />
            <h2 className="mt-4 text-[20px] font-semibold">{contacts.length ? "No contacts match" : "Ready to build your contact list?"}</h2>
            <p className="mt-1 max-w-sm text-[14px] text-ink/55">{contacts.length ? "Try a different search or clear the filters." : "Contacts are created automatically when someone leaves an email or contact info in a form."}</p>
            {!contacts.length && <button onClick={() => { setDraft(blank); setErr(""); setAdding(true); }} className="mt-4 text-[14px] text-plum-600 underline">Or add individually</button>}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[720px] text-left text-[14px]">
              <thead className="bg-lilac/60 text-[11px] uppercase tracking-wide text-ink/50"><tr>{["Contact", "Phone", "Company", "Source form", "Tags", ""].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} className="border-t border-line align-top">
                    <td className="px-4 py-3"><p className="font-medium">{c.name || "–"}</p><p className="text-[13px] text-ink/55">{c.email}</p></td>
                    <td className="px-4 py-3 text-ink/70">{c.phone || "–"}</td>
                    <td className="px-4 py-3 text-ink/70">{c.company || "–"}</td>
                    <td className="px-4 py-3 text-ink/70">{c.formId ? (forms.find((f) => f.id === c.formId)?.title ?? "(deleted)") : "Added manually"}</td>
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

      <Modal open={adding} onClose={() => setAdding(false)} title="Add contact" width="max-w-md"
        footer={<><Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())} onClick={save}>Add contact</Button></>}>
        <div className="space-y-3">
          <div><Label>Email</Label><input autoFocus type="email" className={inputCls} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></div>
          <div><Label>Name</Label><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Phone</Label><input className={inputCls} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} /></div>
            <div><Label>Company</Label><input className={inputCls} value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} /></div>
          </div>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        </div>
      </Modal>
    </RailLayout>
  );
}
