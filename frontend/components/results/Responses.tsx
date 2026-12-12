"use client";

import { useMemo, useState } from "react";
import { Download, Search, Trash2, X } from "lucide-react";
import type { Form, FormResponse } from "@/lib/types";
import { allFields, answerText, plain } from "@/lib/logic";
import { csv } from "@/lib/stats";
import { useStore } from "@/lib/store";
import { Button, Chip, Empty, cn, inputCls } from "@/components/ui/ui";

export function Responses({ form, rs }: { form: Form; rs: FormResponse[] }) {
  const del = useStore((s) => s.deleteResponses);
  const fields = allFields(form).filter((f) => f.type !== "statement");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "completed" | "partial">("all");
  const [ff, setFf] = useState("");
  const [fv, setFv] = useState("");
  const [range, setRange] = useState("all");
  const [sel, setSel] = useState<string[]>([]);
  const [open, setOpen] = useState<FormResponse>();
  const [now] = useState(() => Date.now());

  const rows = useMemo(() => {
    const since = range === "all" ? 0 : now - Number(range) * 864e5;
    return rs
      .filter((r) => (status === "all" ? true : status === "completed" ? r.completed : !r.completed))
      .filter((r) => r.startedAt >= since)
      .filter((r) => !ff || !fv || answerText(fields.find((f) => f.id === ff)!, r.answers[ff]).toLowerCase().includes(fv.toLowerCase()))
      .filter((r) => !q || fields.some((f) => answerText(f, r.answers[f.id]).toLowerCase().includes(q.toLowerCase())))
      .sort((a, b) => b.startedAt - a.startedAt);
  }, [rs, status, range, ff, fv, q, fields, now]);

  const download = () => {
    const blob = new Blob([csv(form, rows)], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${form.title.replace(/\W+/g, "-")}-responses.csv`; a.click();
  };
  const allSel = rows.length > 0 && rows.every((r) => sel.includes(r.id));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 md:max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" /><input className={cn(inputCls, "pl-9")} placeholder="Search responses" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select aria-label="Status" className={cn(inputCls, "w-auto")} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="all">All responses</option><option value="completed">Completed</option><option value="partial">Partial</option></select>
        <select aria-label="Date range" className={cn(inputCls, "w-auto")} value={range} onChange={(e) => setRange(e.target.value)}><option value="all">All time</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>
        <select aria-label="Filter question" className={cn(inputCls, "w-auto max-w-[200px]")} value={ff} onChange={(e) => setFf(e.target.value)}><option value="">Filter by question…</option>{fields.map((f) => <option key={f.id} value={f.id}>{plain(f.title).slice(0, 40)}</option>)}</select>
        {ff && <input className={cn(inputCls, "w-40")} placeholder="contains…" aria-label="Filter value" value={fv} onChange={(e) => setFv(e.target.value)} />}
        <div className="ml-auto flex gap-2">
          {sel.length > 0 && <Button variant="danger" size="sm" onClick={() => { if (confirm(`Delete ${sel.length} response(s)?`)) { del(sel); setSel([]); } }}><Trash2 size={14} /> Delete {sel.length}</Button>}
          <Button variant="secondary" size="sm" onClick={download} disabled={!rows.length}><Download size={14} /> Export CSV</Button>
        </div>
      </div>

      {rows.length === 0 ? <Empty title="No responses match">Adjust the filters, or submit the form to see responses here.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="bg-lilac/60 text-[11px] uppercase tracking-wide text-ink/50">
              <tr>
                <th className="w-10 px-3 py-2.5"><input type="checkbox" aria-label="Select all" checked={allSel} onChange={() => setSel(allSel ? [] : rows.map((r) => r.id))} /></th>
                <th className="px-3 py-2.5 font-medium">Submitted</th><th className="px-3 py-2.5 font-medium">Status</th>
                {fields.slice(0, 5).map((f) => <th key={f.id} className="max-w-[180px] truncate px-3 py-2.5 font-medium">{plain(f.title).slice(0, 32)}</th>)}
                {form.scoring && <th className="px-3 py-2.5 font-medium">Score</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} onClick={() => setOpen(r)} className="cursor-pointer border-t border-line hover:bg-lilac/40">
                  <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Select response" checked={sel.includes(r.id)} onChange={() => setSel((s) => (s.includes(r.id) ? s.filter((x) => x !== r.id) : [...s, r.id]))} /></td>
                  <td className="whitespace-nowrap px-3 py-2.5">{new Date(r.submittedAt ?? r.startedAt).toLocaleString()}</td>
                  <td className="px-3 py-2.5"><Chip tone={r.completed ? "green" : "amber"}>{r.completed ? "Completed" : "Partial"}</Chip></td>
                  {fields.slice(0, 5).map((f) => <td key={f.id} className="max-w-[180px] truncate px-3 py-2.5 text-ink/75">{answerText(f, r.answers[f.id]) || <span className="text-ink/30">–</span>}</td>)}
                  {form.scoring && <td className="px-3 py-2.5">{String(r.vars.score ?? 0)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-[12px] text-ink/45">{rows.length} of {rs.length} responses{fields.length > 5 ? " · open a row or export CSV for all columns" : ""}</p>

      {open && (
        <div className="fixed inset-0 z-[90] flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(undefined)} />
          <aside className="relative flex h-full w-full max-w-md flex-col bg-surface shadow-2xl" aria-label="Response details">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div><h3 className="font-semibold">Response</h3><p className="text-[12px] text-ink/50">{new Date(open.submittedAt ?? open.startedAt).toLocaleString()} · {open.device}</p></div>
              <button aria-label="Close" onClick={() => setOpen(undefined)} className="rounded p-1 hover:bg-lilac"><X size={18} /></button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
              {fields.map((f) => (
                <div key={f.id}><p className="text-[12px] text-ink/50">{plain(f.title)}</p>
                  {f.type === "video_audio" && typeof open.answers[f.id] === "object" && (open.answers[f.id] as Record<string, string>).dataUrl ? ((open.answers[f.id] as Record<string, string>).kind === "video" ? <video src={(open.answers[f.id] as Record<string, string>).dataUrl} controls className="mt-1 max-h-60 rounded bg-black" /> : <audio src={(open.answers[f.id] as Record<string, string>).dataUrl} controls className="mt-1" />) : f.type === "signature" && typeof open.answers[f.id] === "string" ? <img src={String(open.answers[f.id])} alt="Signature" className="mt-1 h-16 rounded border border-line bg-surface" /> : <p className="mt-0.5 text-[15px]">{answerText(f, open.answers[f.id]) || <span className="text-ink/30">No answer</span>}</p>}
                </div>
              ))}
              {form.hiddenFields.map((h) => <div key={h}><p className="text-[12px] text-ink/50">URL parameter: {h}</p><p className="text-[15px]">{open.hidden[h] || "–"}</p></div>)}
              {form.scoring && <div><p className="text-[12px] text-ink/50">Score</p><p className="text-[15px]">{String(open.vars.score ?? 0)}</p></div>}
            </div>
            <div className="border-t border-line p-4"><Button variant="danger" onClick={() => { del([open.id]); setOpen(undefined); }}><Trash2 size={14} /> Delete response</Button></div>
          </aside>
        </div>
      )}
    </div>
  );
}
