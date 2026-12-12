import type { Field, Form, FormResponse } from "./types";
import { allFields, answerText, isAnswered, plain } from "./logic";

export function formStats(form: Form, rs: FormResponse[]) {
  const starts = rs.length;
  const done = rs.filter((r) => r.completed);
  const views = Math.max(form.views, starts);
  const times = done.map((r) => r.durationMs ?? 0).filter((t) => t > 0);
  const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  const funnel = form.pages.map((p, i) => {
    const reached = rs.filter((r) => r.reached.includes(p.id) || (r.completed && i < form.pages.length)).length;
    return { page: p, reached };
  });
  const funnelRows = funnel.map((row, i) => {
    const prev = i === 0 ? starts : funnel[i - 1].reached;
    const lost = Math.max(0, prev - row.reached);
    return { ...row, lost, dropPct: prev ? (lost / prev) * 100 : 0 };
  });
  return {
    views, starts, submissions: done.length,
    completion: starts ? (done.length / starts) * 100 : 0,
    startRate: views ? (starts / views) * 100 : 0,
    avg,
    funnel: funnelRows,
    mobile: rs.filter((r) => r.device === "mobile").length,
    desktop: rs.filter((r) => r.device === "desktop").length,
  };
}

export function fmtDuration(ms: number): string {
  if (!ms) return "–";
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export function perDay(rs: FormResponse[], days = 14) {
  const out: { day: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
    const next = d.getTime() + 864e5;
    out.push({ day: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }), count: rs.filter((r) => r.completed && (r.submittedAt ?? 0) >= d.getTime() && (r.submittedAt ?? 0) < next).length });
  }
  return out;
}

export function fieldSummary(field: Field, rs: FormResponse[]) {
  const vals = rs.map((r) => r.answers[field.id]).filter(isAnswered);
  const counts = new Map<string, number>();
  if (field.choices) {
    field.choices.forEach((c) => counts.set(c.label, 0));
    for (const v of vals) {
      const ids = Array.isArray(v) ? v : [String(v)];
      for (const id of ids) {
        const label = field.choices.find((c) => c.id === id)?.label ?? (id.startsWith("other:") ? "Other" : id);
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
  }
  const nums = vals.map(Number).filter((n) => !Number.isNaN(n));
  return { answered: vals.length, skipped: rs.length - vals.length, counts: [...counts.entries()], nums, vals };
}

export function csv(form: Form, rs: FormResponse[]): string {
  const fields = allFields(form).filter((f) => f.type !== "statement");
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const head = ["Response ID", "Started", "Submitted", "Status", "Device", ...fields.map((f) => plain(f.title)), ...form.hiddenFields, ...(form.scoring ? ["Score"] : [])];
  const rows = rs.map((r) => [
    r.id, new Date(r.startedAt).toISOString(), r.submittedAt ? new Date(r.submittedAt).toISOString() : "", r.completed ? "Completed" : "Partial", r.device,
    ...fields.map((f) => answerText(f, r.answers[f.id])), ...form.hiddenFields.map((h) => r.hidden[h] ?? ""), ...(form.scoring ? [String(r.vars.score ?? 0)] : []),
  ]);
  return [head, ...rows].map((row) => row.map((c) => esc(String(c))).join(",")).join("\n");
}
