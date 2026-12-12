import type {
  Choice, Ending, Field, FieldType, Form, Op, PageLogic, Rule,
} from "./types";
import { uid } from "./id";
import { makeField, mkChoice } from "./questionTypes";
import { OP_SYMBOL } from "./logic";
import { DEFAULT_THEME } from "./themes";

export function newForm(workspaceId: string, title = "Untitled form"): Form {
  const id = uid("form_");
  const first = makeField("short_text", "What's your name?");
  return {
    id,
    workspaceId,
    title,
    status: "draft",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    welcome: { enabled: false, title: "Welcome!", description: "It only takes a minute.", buttonText: "Start" },
    pages: [{ id: uid("p"), fields: [first] }],
    endings: [
      { id: uid("e"), kind: "ending", title: "Thanks for completing this form!", description: "Now create your own: it's free.", buttonText: "" },
    ],
    logic: [],
    variables: [],
    hiddenFields: [],
    scoring: false,
    theme: { ...DEFAULT_THEME, id: uid("t") },
    settings: {
      removeBranding: false,
      closedMessage: "This form is now closed and no longer accepts responses.",
      showProgress: true,
      showNumbers: true,
      notifyEmail: "",
      languages: [],
      translations: {},
      reportShared: false,
    },
    share: {
      slug: id.replace("form_", "").slice(0, 8),
      embedType: "standard",
      width: 100,
      height: 500,
      buttonText: "Launch form",
      hideHeaders: false,
      opacity: 100,
    },
    views: 0,
    integrations: {},
  };
}

/* ---------- draft DSL (used by templates and the AI generator) ---------- */

export interface DraftField {
  key: string;
  type: FieldType;
  title: string;
  required?: boolean;
  choices?: string[];
  points?: number[];
  extra?: Partial<Field>;
}
export interface DraftEnding {
  key: string;
  title: string;
  description?: string;
  kind?: Ending["kind"];
  redirectUrl?: string;
  buttonText?: string;
}
export interface DraftRule {
  page: string;
  match?: "all" | "any";
  when: { field: string; op: Op; value?: string }[];
  jump: string; // field key or ending key
}
export interface Draft {
  title: string;
  welcome?: { title: string; description?: string; buttonText?: string };
  fields: DraftField[];
  endings: DraftEnding[];
  rules?: DraftRule[];
  scoring?: boolean;
  notes?: string[];
}

export function applyDraft(base: Form, d: Draft): Form {
  const keyToField = new Map<string, Field>();
  const pages = d.fields.map((df) => {
    const f = makeField(df.type, df.title);
    f.required = df.required ?? false;
    if (df.choices) {
      f.choices = df.choices.map((label, i): Choice => {
        const c = mkChoice(label);
        if (df.points) c.points = df.points[i] ?? 0;
        return c;
      });
    }
    Object.assign(f, df.extra ?? {});
    keyToField.set(df.key, f);
    return { id: uid("p"), fields: [f] };
  });
  const keyToEnding = new Map<string, Ending>();
  const endings = d.endings.map((de) => {
    const e: Ending = {
      id: uid("e"),
      kind: de.kind ?? "ending",
      title: de.title,
      description: de.description,
      buttonText: de.buttonText,
      redirectUrl: de.redirectUrl,
    };
    keyToEnding.set(de.key, e);
    return e;
  });
  const pageOfField = (key: string) => pages.find((p) => p.fields[0] === keyToField.get(key));
  const logic: PageLogic[] = [];
  for (const dr of d.rules ?? []) {
    const page = pageOfField(dr.page);
    if (!page) continue;
    const target = keyToEnding.get(dr.jump)?.id ?? pageOfField(dr.jump)?.id;
    if (!target) continue;
    const rule: Rule = {
      id: uid("r"),
      match: dr.match ?? "all",
      conditions: dr.when.flatMap((w) => {
        const f = keyToField.get(w.field);
        if (!f) return [];
        const choice = f.choices?.find((c) => c.label === w.value);
        return [{ id: uid("k"), ref: `field:${f.id}`, op: w.op, value: choice?.id ?? w.value ?? "" }];
      }),
      actions: [{ id: uid("a"), type: "jump", target }],
    };
    let pl = logic.find((l) => l.pageId === page.id);
    if (!pl) logic.push((pl = { pageId: page.id, rules: [] }));
    pl.rules.push(rule);
  }
  return {
    ...base,
    title: d.title,
    welcome: d.welcome
      ? { enabled: true, title: d.welcome.title, description: d.welcome.description, buttonText: d.welcome.buttonText ?? "Start" }
      : { ...base.welcome, enabled: false },
    pages,
    endings,
    logic,
    scoring: !!d.scoring,
    updatedAt: Date.now(),
  };
}

export function describeLogic(form: Form): string[] {
  const out: string[] = [];
  for (const pl of form.logic) {
    const page = form.pages.find((p) => p.id === pl.pageId);
    for (const r of pl.rules) {
      const j = r.actions.find((a) => a.type === "jump");
      if (!page || !j) continue;
      const tgtEnding = form.endings.find((e) => e.id === j.target);
      const tgtPage = form.pages.find((p) => p.id === j.target);
      const cond = r.conditions
        .map((c) => {
          const f = form.pages.flatMap((p) => p.fields).find((x) => `field:${x.id}` === c.ref);
          const val = f?.choices?.find((x) => x.id === c.value)?.label ?? c.value;
          return `“${f?.title.replace(/\{\{[^}]+\}\}/g, "…").slice(0, 40) ?? c.ref}” ${OP_SYMBOL[c.op]} ${val}`.trim();
        })
        .join(r.match === "all" ? " and " : " or ");
      out.push(`If ${cond}, go to ${tgtEnding ? `ending “${tgtEnding.title.slice(0, 40)}”` : `“${tgtPage?.fields[0]?.title.slice(0, 40)}”`}`);
    }
  }
  return out;
}
