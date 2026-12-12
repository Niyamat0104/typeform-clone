import type {
  AnswerValue, Condition, Field, Form, FormResponse, Op, Page,
} from "./types";

export interface Ctx {
  answers: Record<string, AnswerValue>;
  vars: Record<string, number | string>;
  hidden: Record<string, string>;
}

/** Title text with recall tokens ({{field:…}}) shown as an ellipsis, for lists and labels. */
export const plain = (s: string): string => s.replace(/\{\{[^}]+\}\}/g, "…");

export const allFields = (form: Form): Field[] => form.pages.flatMap((p) => p.fields);

export function findField(form: Form, id: string): Field | undefined {
  return allFields(form).find((f) => f.id === id);
}

export function pageOf(form: Form, fieldId: string): Page | undefined {
  return form.pages.find((p) => p.fields.some((f) => f.id === fieldId));
}

export function fieldNumber(form: Form, fieldId: string): number {
  const fs = allFields(form).filter((f) => f.type !== "statement");
  return fs.findIndex((f) => f.id === fieldId) + 1;
}

export function isAnswered(v: AnswerValue): boolean {
  if (v === undefined || v === null || v === "") return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "object") return Object.values(v).some((x) => x !== "" && x !== undefined);
  return true;
}

/** Human readable text of an answer (labels instead of choice ids). */
export function answerText(field: Field, v: AnswerValue): string {
  if (!isAnswered(v)) return "";
  const label = (id: string) =>
    field.choices?.find((c) => c.id === id)?.label ??
    (id.startsWith("other:") ? id.slice(6) : id);
  switch (field.type) {
    case "multiple_choice":
    case "picture_choice":
    case "dropdown":
    case "yes_no":
      return Array.isArray(v) ? v.map(label).join(", ") : label(String(v));
    case "ranking":
      return Array.isArray(v) ? v.map((id, i) => `${i + 1}. ${label(id)}`).join("  ") : "";
    case "legal":
      return v ? "Accepted" : "";
    case "contact_info":
    case "address":
      return typeof v === "object" && !Array.isArray(v)
        ? Object.values(v as Record<string, string>).filter(Boolean).join(" · ")
        : String(v);
    case "file_upload":
      return typeof v === "object" && v && "name" in v ? String((v as { name: string }).name) : "";
    case "signature":
      return "Signed";
    case "video_audio":
      return typeof v === "object" && !Array.isArray(v) ? `${(v as Record<string, string>).kind === "video" ? "Video" : "Audio"} recording (${(v as Record<string, string>).seconds}s)` : "";
    case "scheduler":
      return typeof v === "object" && !Array.isArray(v) ? Object.values(v as Record<string, string>).join(" ") : String(v);
    default:
      return String(v);
  }
}

function refValue(ref: string, ctx: Ctx): AnswerValue {
  const [kind, ...rest] = ref.split(":");
  const key = rest.join(":");
  if (kind === "field") return ctx.answers[key];
  if (kind === "var") return ctx.vars[key];
  if (kind === "hidden") return ctx.hidden[key];
  return undefined;
}

export function evalCondition(form: Form, c: Condition, ctx: Ctx): boolean {
  const raw = refValue(c.ref, ctx);
  if (c.op === "answered") return isAnswered(raw);
  if (c.op === "not_answered") return !isAnswered(raw);

  const field = c.ref.startsWith("field:") ? findField(form, c.ref.slice(6)) : undefined;
  const arr = Array.isArray(raw) ? raw.map(String) : null;
  const str = field ? answerText(field, raw) : raw === undefined ? "" : String(raw);
  const val = c.value;
  const valLabel =
    field?.choices?.find((x) => x.id === val)?.label ?? val;

  const num = Number(raw);
  const cmp = Number(val);
  const ops: Record<Op, () => boolean> = {
    is: () => (arr ? arr.length === 1 && arr[0] === val : String(raw ?? "") === val || str === valLabel),
    is_not: () => !(arr ? arr.length === 1 && arr[0] === val : String(raw ?? "") === val || str === valLabel),
    contains: () => (arr ? arr.includes(val) : str.toLowerCase().includes(valLabel.toLowerCase())),
    not_contains: () => !(arr ? arr.includes(val) : str.toLowerCase().includes(valLabel.toLowerCase())),
    begins_with: () => str.toLowerCase().startsWith(val.toLowerCase()),
    ends_with: () => str.toLowerCase().endsWith(val.toLowerCase()),
    gt: () => isAnswered(raw) && num > cmp,
    gte: () => isAnswered(raw) && num >= cmp,
    lt: () => isAnswered(raw) && num < cmp,
    lte: () => isAnswered(raw) && num <= cmp,
    answered: () => true,
    not_answered: () => true,
  };
  return ops[c.op]();
}

export function initialVars(form: Form): Record<string, number | string> {
  const v: Record<string, number | string> = {};
  if (form.scoring) v.score = 0;
  for (const x of form.variables) v[x.name] = x.initial;
  return v;
}

/** Points collected from choices when scoring is on. */
export function computeScore(form: Form, answers: Record<string, AnswerValue>): number {
  if (!form.scoring) return 0;
  let s = 0;
  for (const f of allFields(form)) {
    const a = answers[f.id];
    if (!f.choices || !isAnswered(a)) continue;
    const ids = Array.isArray(a) ? a : [String(a)];
    for (const id of ids) s += f.choices.find((c) => c.id === id)?.points ?? 0;
  }
  return s;
}

export type Next = { kind: "page"; id: string } | { kind: "ending"; id: string };

/** Evaluate page logic. Returns the next destination and updated variables. */
export function resolveNext(
  form: Form,
  pageId: string,
  ctx: Ctx,
): { next: Next; vars: Record<string, number | string> } {
  const vars = { ...ctx.vars };
  if (form.scoring) vars.score = computeScore(form, ctx.answers);
  const c2: Ctx = { ...ctx, vars };
  const idx = form.pages.findIndex((p) => p.id === pageId);
  const logic = form.logic.find((l) => l.pageId === pageId);

  const toNext = (target?: string): Next | undefined => {
    if (!target) return undefined;
    if (form.pages.some((p) => p.id === target)) return { kind: "page", id: target };
    if (form.endings.some((e) => e.id === target)) return { kind: "ending", id: target };
    return undefined;
  };

  let jump: Next | undefined;
  for (const rule of logic?.rules ?? []) {
    if (!rule.conditions.length) continue;
    const results = rule.conditions.map((c) => evalCondition(form, c, c2));
    const ok = rule.match === "all" ? results.every(Boolean) : results.some(Boolean);
    if (!ok) continue;
    for (const a of rule.actions) {
      if (a.type === "jump") {
        jump = jump ?? toNext(a.target);
      } else if (a.variable) {
        const cur = Number(vars[a.variable] ?? 0);
        const n = Number(a.value ?? 0);
        vars[a.variable] = a.type === "add" ? cur + n : a.type === "subtract" ? cur - n : n;
      }
    }
    if (jump) break;
  }
  if (!jump) jump = toNext(logic?.otherwise);
  if (!jump) {
    const nextPage = form.pages[idx + 1];
    jump = nextPage
      ? { kind: "page", id: nextPage.id }
      : { kind: "ending", id: form.endings[0]?.id ?? "" };
  }
  return { next: jump, vars };
}

/** Replace {{field:ID}}, {{var:NAME}}, {{hidden:NAME}} tokens. */
export function pipe(text: string | undefined, form: Form, ctx: Ctx): string {
  if (!text) return "";
  return text.replace(/\{\{(field|var|hidden):([^}]+)\}\}/g, (_m, kind: string, key: string) => {
    if (kind === "field") {
      const f = findField(form, key);
      return f ? answerText(f, ctx.answers[key]) || "…" : "";
    }
    if (kind === "var") return String(ctx.vars[key] ?? 0);
    return ctx.hidden[key] ?? "";
  });
}

export const OP_SYMBOL: Record<Op, string> = {
  is: "is", is_not: "is not", contains: "contains", not_contains: "doesn't contain",
  begins_with: "begins with", ends_with: "ends with", gt: ">", gte: "≥", lt: "<", lte: "≤",
  answered: "is answered", not_answered: "is not answered",
};

export const OPS_BY_TYPE = (f?: Field): { op: Op; label: string }[] => {
  const choice = f && ["multiple_choice", "picture_choice", "dropdown", "yes_no", "ranking"].includes(f.type);
  const numeric = f && ["number", "rating", "opinion_scale", "nps"].includes(f.type);
  const base: { op: Op; label: string }[] = [];
  if (choice) base.push({ op: "is", label: "is" }, { op: "is_not", label: "is not" }, { op: "contains", label: "contains" });
  else if (numeric)
    base.push(
      { op: "is", label: "equals" }, { op: "is_not", label: "does not equal" },
      { op: "gt", label: "is greater than" }, { op: "gte", label: "is greater or equal to" },
      { op: "lt", label: "is lower than" }, { op: "lte", label: "is lower or equal to" },
    );
  else
    base.push(
      { op: "is", label: "is" }, { op: "is_not", label: "is not" }, { op: "contains", label: "contains" },
      { op: "not_contains", label: "does not contain" }, { op: "begins_with", label: "begins with" },
      { op: "ends_with", label: "ends with" },
    );
  base.push({ op: "answered", label: "is answered" }, { op: "not_answered", label: "is not answered" });
  return base;
};

export function responseDuration(r: FormResponse): number | undefined {
  return r.submittedAt ? r.submittedAt - r.startedAt : undefined;
}
