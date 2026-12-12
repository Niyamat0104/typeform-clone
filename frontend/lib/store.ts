"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import type {
  ActivityEntry, Automation, Contact, Form, FormResponse, Org, Plan, Theme,
  User, Workspace,
} from "./types";
import { uid } from "./id";
import { newForm } from "./formFactory";
import { allFields, answerText } from "./logic";

interface State {
  user?: User;
  org: Org;
  workspaces: Workspace[];
  activeWorkspaceId: string;
  forms: Form[];
  responses: FormResponse[];
  themes: Theme[];
  contacts: Contact[];
  automations: Automation[];
  activity: ActivityEntry[];
  cookieAccepted: boolean;

  signup: (name: string, email: string, orgName: string) => void;
  login: (email: string) => void;
  logout: () => void;
  updateUser: (p: Partial<User>) => void;
  updateOrg: (p: Partial<Org>) => void;
  setPlan: (p: Plan) => void;

  addWorkspace: (name: string) => string;
  renameWorkspace: (id: string, name: string) => void;
  deleteWorkspace: (id: string) => void;
  setActiveWorkspace: (id: string) => void;

  addForm: (form: Form) => void;
  createBlankForm: (title?: string) => string;
  updateForm: (id: string, fn: (f: Form) => void) => void;
  replaceForm: (form: Form) => void;
  deleteForm: (id: string) => void;
  duplicateForm: (id: string) => string | undefined;

  addView: (formId: string) => void;
  startResponse: (r: FormResponse) => void;
  patchResponse: (id: string, p: Partial<FormResponse>) => void;
  completeResponse: (id: string, p: Partial<FormResponse>) => void;
  deleteResponses: (ids: string[]) => void;
  addDemoResponses: (formId: string, n: number) => void;

  saveTheme: (t: Theme) => void;
  deleteTheme: (id: string) => void;

  updateContact: (id: string, p: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  addAutomation: (a: Automation) => void;
  updateAutomation: (id: string, p: Partial<Automation>) => void;
  deleteAutomation: (id: string) => void;
  log: (formId: string, integration: string, note: string) => void;
  acceptCookies: () => void;
}

const defaultOrg = (name = "My organization", email = ""): Org => ({
  name,
  plan: "plus",
  members: email ? [{ id: uid("m"), email, role: "owner" }] : [],
  brandKit: {
    name: "Brand kit",
    font: "var(--font-dm-sans), system-ui, sans-serif",
    background: "#3b1f4d",
    question: "#ffffff",
    answer: "#e4bdf7",
    button: "#e4bdf7",
    buttonText: "#3b1f4d",
  },
  billing: { name: "", email, address: "" },
});

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      user: undefined,
      org: defaultOrg(),
      workspaces: [],
      activeWorkspaceId: "",
      forms: [],
      responses: [],
      themes: [],
      contacts: [],
      automations: [],
      activity: [],
      cookieAccepted: false,

      signup: (name, email, orgName) => {
        const ws: Workspace = { id: uid("ws_"), name: "My workspace" };
        set({
          user: { name, email, prefs: { product: true, tips: true, newsletter: false } },
          org: defaultOrg(orgName || `${name}'s organization`, email),
          workspaces: [ws],
          activeWorkspaceId: ws.id,
        });
      },
      login: (email) => {
        const s = get();
        if (s.user && s.user.email === email) return;
        const name = email.split("@")[0].replace(/[._-]/g, " ");
        const ws = s.workspaces[0] ?? { id: uid("ws_"), name: "My workspace" };
        set({
          user: s.user ?? { name, email, prefs: { product: true, tips: true, newsletter: false } },
          org: s.org.members.length ? s.org : defaultOrg(`${name}'s organization`, email),
          workspaces: s.workspaces.length ? s.workspaces : [ws],
          activeWorkspaceId: s.activeWorkspaceId || ws.id,
        });
      },
      logout: () => set({ user: undefined }),
      updateUser: (p) => set((s) => ({ user: s.user ? { ...s.user, ...p } : s.user })),
      updateOrg: (p) => set((s) => ({ org: { ...s.org, ...p } })),
      setPlan: (plan) => set((s) => ({ org: { ...s.org, plan } })),

      addWorkspace: (name) => {
        const ws = { id: uid("ws_"), name };
        set((s) => ({ workspaces: [...s.workspaces, ws], activeWorkspaceId: ws.id }));
        return ws.id;
      },
      renameWorkspace: (id, name) =>
        set((s) => ({ workspaces: s.workspaces.map((w) => (w.id === id ? { ...w, name } : w)) })),
      deleteWorkspace: (id) =>
        set((s) => {
          if (s.workspaces.length < 2) return s;
          const rest = s.workspaces.filter((w) => w.id !== id);
          return {
            workspaces: rest,
            forms: s.forms.filter((f) => f.workspaceId !== id),
            activeWorkspaceId: s.activeWorkspaceId === id ? rest[0].id : s.activeWorkspaceId,
          };
        }),
      setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),

      addForm: (form) => set((s) => ({ forms: [form, ...s.forms] })),
      createBlankForm: (title) => {
        const f = newForm(get().activeWorkspaceId, title);
        set((s) => ({ forms: [f, ...s.forms] }));
        return f.id;
      },
      updateForm: (id, fn) =>
        set((s) => ({
          forms: s.forms.map((f) => {
            if (f.id !== id) return f;
            const c = structuredClone(f);
            fn(c);
            c.updatedAt = Date.now();
            return c;
          }),
        })),
      replaceForm: (form) =>
        set((s) => ({ forms: s.forms.map((f) => (f.id === form.id ? { ...form, updatedAt: Date.now() } : f)) })),
      deleteForm: (id) =>
        set((s) => ({
          forms: s.forms.filter((f) => f.id !== id),
          responses: s.responses.filter((r) => r.formId !== id),
        })),
      duplicateForm: (id) => {
        const src = get().forms.find((f) => f.id === id);
        if (!src) return;
        const copy: Form = {
          ...structuredClone(src),
          id: uid("form_"),
          title: `${src.title} (copy)`,
          status: "draft",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          views: 0,
        };
        copy.share.slug = copy.id.replace("form_", "").slice(0, 8);
        set((s) => ({ forms: [copy, ...s.forms] }));
        return copy.id;
      },

      addView: (formId) =>
        set((s) => ({ forms: s.forms.map((f) => (f.id === formId ? { ...f, views: f.views + 1 } : f)) })),
      startResponse: (r) => set((s) => ({ responses: [...s.responses, r] })),
      patchResponse: (id, p) =>
        set((s) => ({ responses: s.responses.map((r) => (r.id === id ? { ...r, ...p } : r)) })),
      completeResponse: (id, p) => {
        set((s) => ({
          responses: s.responses.map((r) =>
            r.id === id ? { ...r, ...p, completed: true, submittedAt: Date.now(), durationMs: Date.now() - r.startedAt } : r,
          ),
        }));
        const s = get();
        const resp = s.responses.find((r) => r.id === id);
        const form = s.forms.find((f) => f.id === resp?.formId);
        if (!resp || !form) return;
        extractContact(form, resp, set);
        runIntegrations(form, resp, get);
        runAutomations(form, resp, get, set);
      },
      deleteResponses: (ids) => set((s) => ({ responses: s.responses.filter((r) => !ids.includes(r.id)) })),
      addDemoResponses: (formId, n) => {
        const form = get().forms.find((f) => f.id === formId);
        if (!form) return;
        const out: FormResponse[] = [];
        const names = ["Ava Patel", "Liam Chen", "Noah Garcia", "Mia Rossi", "Zoe Kim", "Omar Haddad", "Ivy Novak", "Leo Sato"];
        for (let i = 0; i < n; i++) {
          const answers: FormResponse["answers"] = {};
          const reached: string[] = [];
          const completed = Math.random() > 0.35;
          const stopAt = completed ? form.pages.length : Math.max(1, Math.floor(Math.random() * form.pages.length));
          form.pages.slice(0, stopAt).forEach((p) => {
            reached.push(p.id);
            for (const f of p.fields) {
              const name = names[Math.floor(Math.random() * names.length)];
              const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
              switch (f.type) {
                case "short_text": answers[f.id] = name; break;
                case "long_text": answers[f.id] = pick(["Looking forward to it!", "Could you share more details?", "Great product so far.", "Needs a faster checkout."]); break;
                case "email": answers[f.id] = `${name.split(" ")[0].toLowerCase()}${Math.floor(Math.random() * 90)}@example.com`; break;
                case "phone": answers[f.id] = `+1 555 01${Math.floor(10 + Math.random() * 89)}`; break;
                case "website": answers[f.id] = "https://example.com"; break;
                case "contact_info": answers[f.id] = { firstName: name.split(" ")[0], lastName: name.split(" ")[1], email: `${name.split(" ")[0].toLowerCase()}@example.com` }; break;
                case "number": answers[f.id] = Math.floor(1 + Math.random() * 10); break;
                case "rating": answers[f.id] = Math.floor(1 + Math.random() * (f.steps ?? 5)); break;
                case "opinion_scale": answers[f.id] = Math.floor(1 + Math.random() * (f.steps ?? 10)); break;
                case "nps": answers[f.id] = Math.floor(Math.random() * 11); break;
                case "date": answers[f.id] = new Date(Date.now() + Math.random() * 6e8).toISOString().slice(0, 10); break;
                case "yes_no": answers[f.id] = pick(["yes", "no"]); break;
                case "legal": answers[f.id] = true; break;
                case "multiple_choice": case "picture_choice": case "dropdown":
                  if (f.choices?.length) answers[f.id] = f.multiple ? [pick(f.choices).id] : pick(f.choices).id; break;
                default: break;
              }
            }
          });
          const startedAt = Date.now() - Math.floor(Math.random() * 12 * 864e5);
          out.push({
            id: uid("r"), formId, startedAt, completed,
            submittedAt: completed ? startedAt + 30000 + Math.random() * 150000 : undefined,
            durationMs: completed ? 30000 + Math.random() * 150000 : undefined,
            answers, reached, lang: "en", hidden: {}, vars: {},
            device: Math.random() > 0.55 ? "mobile" : "desktop",
          });
        }
        set((s) => ({
          responses: [...s.responses, ...out],
          forms: s.forms.map((f) => (f.id === formId ? { ...f, views: f.views + Math.round(n * 1.8) } : f)),
        }));
      },

      saveTheme: (t) =>
        set((s) => ({
          themes: s.themes.some((x) => x.id === t.id) ? s.themes.map((x) => (x.id === t.id ? t : x)) : [...s.themes, t],
        })),
      deleteTheme: (id) => set((s) => ({ themes: s.themes.filter((t) => t.id !== id) })),

      updateContact: (id, p) =>
        set((s) => ({ contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...p } : c)) })),
      deleteContact: (id) => set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) })),
      addAutomation: (a) => set((s) => ({ automations: [a, ...s.automations] })),
      updateAutomation: (id, p) =>
        set((s) => ({ automations: s.automations.map((a) => (a.id === id ? { ...a, ...p } : a)) })),
      deleteAutomation: (id) => set((s) => ({ automations: s.automations.filter((a) => a.id !== id) })),
      log: (formId, integration, note) =>
        set((s) => ({ activity: [{ id: uid("a"), at: Date.now(), formId, integration, note }, ...s.activity].slice(0, 200) })),
      acceptCookies: () => set({ cookieAccepted: true }),
    }),
    { name: "askly-store-v1" },
  ),
);

type Set = (fn: (s: State) => Partial<State>) => void;
type Get = () => State;

function extractContact(form: Form, resp: FormResponse, set: Set) {
  let email = "", name = "", phone = "", company = "";
  for (const f of allFields(form)) {
    const v = resp.answers[f.id];
    if (!v) continue;
    if (f.type === "email" && typeof v === "string") email = email || v;
    if (f.type === "phone" && typeof v === "string") phone = phone || v;
    if (f.type === "contact_info" && typeof v === "object") {
      const o = v as Record<string, string>;
      email = email || o.email || "";
      phone = phone || o.phone || "";
      company = company || o.company || "";
      name = name || [o.firstName, o.lastName].filter(Boolean).join(" ");
    }
    if (f.type === "short_text" && !name && /name/i.test(f.title) && typeof v === "string") name = v;
  }
  if (!email) return;
  set((s) => {
    const existing = s.contacts.find((c) => c.email.toLowerCase() === email.toLowerCase());
    if (existing)
      return { contacts: s.contacts.map((c) => (c === existing ? { ...c, name: c.name || name, phone: c.phone || phone, company: c.company || company } : c)) };
    return { contacts: [{ id: uid("ct"), email, name, phone, company, formId: form.id, createdAt: Date.now(), tags: [] }, ...s.contacts] };
  });
}

function runIntegrations(form: Form, resp: FormResponse, get: Get) {
  const { log } = get();
  const payload = () => ({
    form: form.title,
    submittedAt: new Date().toISOString(),
    answers: Object.fromEntries(allFields(form).map((f) => [f.title, answerText(f, resp.answers[f.id])])),
  });
  for (const [key, cfg] of Object.entries(form.integrations)) {
    if (cfg.enabled !== "true") continue;
    if (key === "webhooks" && cfg.url) {
      fetch(cfg.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload()), mode: "no-cors" })
        .then(() => log(form.id, key, `POST sent to ${cfg.url}`))
        .catch(() => log(form.id, key, `POST to ${cfg.url} failed`));
    } else {
      log(form.id, key, `Simulated delivery of a new response${cfg.target ? ` to ${cfg.target}` : ""}`);
    }
  }
}

function runAutomations(form: Form, resp: FormResponse, get: Get, set: Set) {
  for (const a of get().automations) {
    if (!a.enabled || a.formId !== form.id) continue;
    if (a.conditionRef) {
      const fid = a.conditionRef.replace("field:", "");
      const f = allFields(form).find((x) => x.id === fid);
      if (!f) continue;
      const txt = answerText(f, resp.answers[fid]).toLowerCase();
      if (a.conditionValue && txt !== a.conditionValue.toLowerCase()) continue;
    }
    let note = "";
    if (a.action === "tag") {
      const email = [...allFields(form)].map((f) => {
        const v = resp.answers[f.id];
        return f.type === "email" ? String(v ?? "") : typeof v === "object" && v && "email" in v ? String((v as Record<string, string>).email) : "";
      }).find(Boolean);
      set((s) => ({ contacts: s.contacts.map((c) => (email && c.email === email && !c.tags.includes(a.actionValue) ? { ...c, tags: [...c.tags, a.actionValue] } : c)) }));
      note = `Tagged contact “${a.actionValue}”`;
    } else if (a.action === "webhook") {
      fetch(a.actionValue, { method: "POST", mode: "no-cors", body: JSON.stringify({ form: form.title, responseId: resp.id }) }).catch(() => {});
      note = `Webhook POST to ${a.actionValue}`;
    } else if (a.action === "email") note = `Simulated email to ${a.actionValue}`;
    else note = `Simulated Slack message to ${a.actionValue}`;
    set((s) => ({
      automations: s.automations.map((x) => (x.id === a.id ? { ...x, runs: [{ at: Date.now(), responseId: resp.id, note }, ...x.runs].slice(0, 50) } : x)),
    }));
  }
}


const noopSubscribe = () => () => {};
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
