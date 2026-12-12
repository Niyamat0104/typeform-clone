"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import type {
  ActivityEntry, Automation, Contact, Form, FormResponse, Org, Plan, Theme, User, Workspace,
} from "./types";
import { uid } from "./id";
import { newForm } from "./formFactory";
import { ApiError, api, refreshSession, setAccessToken, setAuthLostHandler } from "./api";
import { celebratePublish } from "./celebrate";

type Status = "booting" | "anon" | "ready";
type Prefs = { product: boolean; tips: boolean; newsletter: boolean };
type UserWithPrefs = User & { prefs: Prefs };

interface Live {
  views: Record<string, number>;
  responses: FormResponse[];
  contacts: Contact[];
  automations: Automation[];
  activity: ActivityEntry[];
}
interface Bootstrap extends Live {
  user: { id: number; name: string; email: string; terms_accepted_at?: string | null; onboarding_completed_at?: string | null };
  org: Org;
  prefs: Prefs;
  themes: Theme[];
  workspaces: Workspace[];
  forms: Form[];
}
interface AuthOut { access_token: string }

interface State {
  status: Status;
  user?: UserWithPrefs;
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
  /** last problem talking to the server (shown as a toast) */
  syncError?: string;
  /** number of saves currently in flight or waiting to be sent */
  pending: number;

  init: () => Promise<void>;
  refreshLive: () => Promise<void>;
  clearSyncError: () => void;

  signup: (name: string, email: string, password: string, orgName: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  acceptConsent: (c: { marketing_emails: boolean; personalization: boolean; data_enrichment: boolean }) => Promise<void>;
  completeOnboarding: (purpose: string, goal: string) => Promise<void>;
  saveProfile: (p: { name?: string; email?: string; current_password?: string }) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  updateUser: (p: { prefs: Prefs }) => void;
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
  setSlug: (id: string, slug: string) => Promise<void>;

  deleteResponses: (ids: string[]) => void;
  addDemoResponses: (formId: string, n: number) => void;

  saveTheme: (t: Theme) => void;
  deleteTheme: (id: string) => void;

  addContact: (c: { email: string; name: string; phone: string; company: string }) => Promise<void>;
  updateContact: (id: string, p: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  addAutomation: (a: Automation) => void;
  updateAutomation: (id: string, p: Partial<Automation>) => void;
  deleteAutomation: (id: string) => void;
  acceptCookies: () => void;
}

const blankOrg = (): Org => ({
  name: "My organization",
  plan: "plus",
  members: [],
  brandKit: {
    name: "Brand kit",
    font: "var(--font-dm-sans), system-ui, sans-serif",
    background: "#3b1f4d",
    question: "#ffffff",
    answer: "#e4bdf7",
    button: "#e4bdf7",
    buttonText: "#3b1f4d",
  },
  billing: { name: "", email: "", address: "" },
});

const emptyData = {
  user: undefined, org: blankOrg(), workspaces: [] as Workspace[], forms: [] as Form[], responses: [] as FormResponse[],
  themes: [] as Theme[], contacts: [] as Contact[], automations: [] as Automation[], activity: [] as ActivityEntry[],
};

const toUser = (u: Bootstrap["user"], prefs: Prefs): UserWithPrefs => ({
  id: u.id, name: u.name, email: u.email,
  termsAcceptedAt: u.terms_accepted_at, onboardingCompletedAt: u.onboarding_completed_at, prefs,
});

/** the part of a form that is stored as its "content" on the server */
function toContent(f: Form) {
  const { id, workspaceId, title, status, createdAt, updatedAt, views, ...rest } = f;
  void id; void workspaceId; void title; void status; void createdAt; void updatedAt; void views;
  return rest;
}

// ---- background saving ---------------------------------------------------------
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const inflight = new Set<string>();
const dirtyAgain = new Set<string>();
const creating = new Map<string, Promise<unknown>>();
const patches = new Map<string, Record<string, unknown>>();

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const fail = (e: unknown, fallback = "Something went wrong saving your changes") => {
        set({ syncError: e instanceof ApiError ? e.message : fallback });
      };
      const bump = (n: number) => set((s) => ({ pending: Math.max(0, s.pending + n) }));

      /** run a background write, tracking it for the "Saving…" indicator */
      const track = async (p: Promise<unknown>, onError?: (e: unknown) => void) => {
        bump(1);
        try { await p; } catch (e) { (onError ?? fail)(e); } finally { bump(-1); }
      };

      /** coalesce rapid edits (typing, colour pickers) into one request per key */
      const debounced = (key: string, patch: Record<string, unknown>, run: (merged: Record<string, unknown>) => Promise<unknown>, ms = 600) => {
        patches.set(key, { ...(patches.get(key) ?? {}), ...patch });
        const t = timers.get(key);
        if (t) clearTimeout(t);
        bump(t ? 0 : 1);
        timers.set(key, setTimeout(async () => {
          timers.delete(key);
          const merged = patches.get(key) ?? {};
          patches.delete(key);
          try { await run(merged); } catch (e) { fail(e); } finally { bump(-1); }
        }, ms));
      };

      const flushForm = async (ref: string) => {
        if (inflight.has(ref)) { dirtyAgain.add(ref); return; }
        const t = timers.get("form:" + ref);
        if (t) { clearTimeout(t); timers.delete("form:" + ref); bump(-1); }
        inflight.add(ref);
        bump(1);
        try {
          await creating.get(ref);
          const f = get().forms.find((x) => x.id === ref);
          if (!f) return;
          const sentStatus = f.status;
          try {
            await api.put(`/studio/forms/${ref}`, {
              workspace_id: f.workspaceId, title: f.title, status: f.status, content: toContent(f),
            });
          } catch (e) {
            if (e instanceof ApiError && e.status === 422 && sentStatus === "published") {
              // the server refused to publish (e.g. no questions): go back to draft
              set((s) => ({ forms: s.forms.map((x) => (x.id === ref ? { ...x, status: "draft" } : x)) }));
            }
            fail(e);
          }
        } finally {
          inflight.delete(ref);
          bump(-1);
          if (dirtyAgain.delete(ref)) void flushForm(ref);
        }
      };
      const scheduleForm = (ref: string) => {
        const key = "form:" + ref;
        const t = timers.get(key);
        if (t) clearTimeout(t);
        else bump(1);
        timers.set(key, setTimeout(() => { void flushForm(ref); }, 700));
      };

      const createOnServer = (form: Form) => {
        const p = (async () => {
          try {
            const res = await api.post<Form>("/studio/forms", {
              id: form.id, workspace_id: form.workspaceId, title: form.title, status: form.status, content: toContent(form),
            });
            // the server picks the public link ending
            set((s) => ({ forms: s.forms.map((x) => (x.id === form.id ? { ...x, share: { ...x.share, slug: res.share.slug } } : x)) }));
          } catch (e) {
            set((s) => ({ forms: s.forms.filter((x) => x.id !== form.id) }));
            fail(e, "Couldn't create the form");
          } finally {
            creating.delete(form.id);
          }
        })();
        creating.set(form.id, p);
        void track(p);
      };

      const load = (b: Bootstrap) => {
        const prefs = b.prefs;
        const active = get().activeWorkspaceId;
        set({
          status: "ready",
          user: toUser(b.user, prefs),
          org: b.org,
          themes: b.themes,
          workspaces: b.workspaces,
          activeWorkspaceId: b.workspaces.some((w) => w.id === active) ? active : (b.workspaces[0]?.id ?? ""),
          forms: b.forms.map((f) => ({ ...f, views: b.views?.[f.id] ?? f.views ?? 0 })),
          responses: b.responses, contacts: b.contacts, automations: b.automations, activity: b.activity,
        });
      };

      const resetLocal = () => {
        setAccessToken(undefined);
        timers.forEach(clearTimeout); timers.clear(); patches.clear();
        set({ ...emptyData, status: "anon", activeWorkspaceId: "", pending: 0 });
      };

      setAuthLostHandler(() => { if (get().status === "ready") resetLocal(); });

      const saveSettings = (body: { org?: Org; prefs?: Prefs }, key: string) =>
        debounced(key, body, (m) => api.put("/studio/settings", m));

      return {
        status: "booting",
        ...emptyData,
        activeWorkspaceId: "",
        cookieAccepted: false,
        pending: 0,

        init: (() => {
          let once: Promise<void> | null = null;
          return () => {
            if (get().status !== "booting") return Promise.resolve();
            if (!once) {
              once = (async () => {
                let ok = await refreshSession();
                if (!ok) { await new Promise((r) => setTimeout(r, 400)); ok = await refreshSession(); } // another tab may have just rotated it
                if (!ok) { set({ status: "anon" }); return; }
                try { load(await api.get<Bootstrap>("/studio/bootstrap")); }
                catch { set({ status: "anon" }); }
              })();
            }
            return once;
          };
        })(),

        refreshLive: async () => {
          if (get().status !== "ready") return;
          try {
            const l = await api.get<Live>("/studio/live");
            set((s) => ({
              responses: l.responses, contacts: l.contacts, automations: l.automations, activity: l.activity,
              forms: s.forms.map((f) => (f.id in l.views ? { ...f, views: l.views[f.id] } : f)),
            }));
          } catch { /* transient: try again on the next tick */ }
        },
        clearSyncError: () => set({ syncError: undefined }),

        signup: async (name, email, password, orgName) => {
          const a = await api.post<AuthOut>("/auth/signup", { name, email, password }, false);
          setAccessToken(a.access_token);
          set({ status: "booting" });
          load(await api.get<Bootstrap>("/studio/bootstrap"));
          if (orgName.trim()) get().updateOrg({ name: orgName.trim().slice(0, 100) });
        },
        login: async (email, password) => {
          const a = await api.post<AuthOut>("/auth/login", { email, password }, false);
          setAccessToken(a.access_token);
          load(await api.get<Bootstrap>("/studio/bootstrap"));
        },
        logout: async () => {
          try { await api.post("/auth/logout", undefined, false); } catch { /* cookie is cleared by the server when reachable */ }
          resetLocal();
        },
        acceptConsent: async (c) => {
          const u = await api.post<Bootstrap["user"]>("/auth/consent", { accept_terms: true, ...c });
          set((s) => ({ user: s.user ? toUser(u, s.user.prefs) : s.user }));
        },
        completeOnboarding: async (purpose, goal) => {
          const u = await api.post<Bootstrap["user"]>("/auth/onboarding", { purpose, goal });
          set((s) => ({ user: s.user ? toUser(u, s.user.prefs) : s.user }));
        },
        saveProfile: async (p) => {
          const u = await api.patch<Bootstrap["user"]>("/auth/me", p);
          set((s) => ({ user: s.user ? toUser(u, s.user.prefs) : s.user }));
        },
        changePassword: async (current, next) => {
          const a = await api.post<AuthOut>("/auth/change-password", { current_password: current, new_password: next });
          setAccessToken(a.access_token);
        },
        updateUser: (p) => {
          set((s) => ({ user: s.user ? { ...s.user, prefs: p.prefs } : s.user }));
          saveSettings({ prefs: p.prefs }, "settings:prefs");
        },
        updateOrg: (p) => {
          set((s) => ({ org: { ...s.org, ...p } }));
          debounced("settings:org", {}, () => api.put("/studio/settings", { org: get().org }));
        },
        setPlan: (plan) => get().updateOrg({ plan }),

        addWorkspace: (name) => {
          const ws: Workspace = { id: uid("ws"), name };
          set((s) => ({ workspaces: [...s.workspaces, ws], activeWorkspaceId: ws.id }));
          void track(api.post("/studio/workspaces", { id: ws.id, name }), (e) => {
            set((s) => ({ workspaces: s.workspaces.filter((w) => w.id !== ws.id), activeWorkspaceId: s.workspaces[0]?.id ?? "" }));
            fail(e);
          });
          return ws.id;
        },
        renameWorkspace: (id, name) => {
          set((s) => ({ workspaces: s.workspaces.map((w) => (w.id === id ? { ...w, name } : w)) }));
          void track(api.patch(`/studio/workspaces/${id}`, { name }));
        },
        deleteWorkspace: (id) => {
          const s0 = get();
          if (s0.workspaces.length < 2) return;
          const rest = s0.workspaces.filter((w) => w.id !== id);
          set((s) => ({
            workspaces: rest,
            forms: s.forms.filter((f) => f.workspaceId !== id),
            activeWorkspaceId: s.activeWorkspaceId === id ? rest[0].id : s.activeWorkspaceId,
          }));
          void track(api.del(`/studio/workspaces/${id}`));
        },
        setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),

        addForm: (form) => {
          set((s) => ({ forms: [form, ...s.forms] }));
          createOnServer(form);
        },
        createBlankForm: (title) => {
          const f = newForm(get().activeWorkspaceId, title);
          get().addForm(f);
          return f.id;
        },
        updateForm: (id, fn) => {
          const before = get().forms.find((f) => f.id === id);
          set((s) => ({
            forms: s.forms.map((f) => {
              if (f.id !== id) return f;
              const c = structuredClone(f);
              fn(c);
              c.updatedAt = Date.now();
              return c;
            }),
          }));
          const after = get().forms.find((f) => f.id === id);
          if (!before || !after) return;
          // publishing / unpublishing takes effect right away, everything else is debounced
          if (before.status !== after.status) {
            void flushForm(id).then(() => {
              // celebrate only once the server accepted it (a refused publish falls back to draft)
              if (before.status !== "published" && get().forms.find((f) => f.id === id)?.status === "published") celebratePublish();
            });
          } else scheduleForm(id);
        },
        replaceForm: (form) => {
          set((s) => ({ forms: s.forms.map((f) => (f.id === form.id ? { ...form, updatedAt: Date.now() } : f)) }));
          scheduleForm(form.id);
        },
        deleteForm: (id) => {
          const t = timers.get("form:" + id);
          if (t) { clearTimeout(t); timers.delete("form:" + id); bump(-1); }
          set((s) => ({ forms: s.forms.filter((f) => f.id !== id), responses: s.responses.filter((r) => r.formId !== id) }));
          void track((async () => { await creating.get(id); await api.del(`/studio/forms/${id}`); })());
        },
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
          get().addForm(copy);
          return copy.id;
        },
        setSlug: async (id, slug) => {
          await creating.get(id);
          const r = await api.put<{ slug: string }>(`/studio/forms/${id}/slug`, { slug });
          set((s) => ({ forms: s.forms.map((f) => (f.id === id ? { ...f, share: { ...f.share, slug: r.slug } } : f)) }));
        },

        deleteResponses: (ids) => {
          const byForm = new Map<string, string[]>();
          for (const r of get().responses) if (ids.includes(r.id)) byForm.set(r.formId, [...(byForm.get(r.formId) ?? []), r.id]);
          set((s) => ({ responses: s.responses.filter((r) => !ids.includes(r.id)) }));
          byForm.forEach((list, formId) => void track(api.post(`/studio/forms/${formId}/responses/delete`, { ids: list })));
        },
        addDemoResponses: (formId, n) => {
          const form = get().forms.find((f) => f.id === formId);
          if (!form) return;
          const out = demoResponses(form, n);
          const extraViews = Math.round(n * 1.8);
          set((s) => ({
            responses: [...s.responses, ...out],
            forms: s.forms.map((f) => (f.id === formId ? { ...f, views: f.views + extraViews } : f)),
          }));
          void track(api.post(`/studio/forms/${formId}/responses/bulk`, { responses: out, extraViews }));
        },

        saveTheme: (t) => {
          set((s) => ({ themes: s.themes.some((x) => x.id === t.id) ? s.themes.map((x) => (x.id === t.id ? t : x)) : [...s.themes, t] }));
          debounced("themes", {}, () => api.put("/studio/themes", { themes: get().themes }));
        },
        deleteTheme: (id) => {
          set((s) => ({ themes: s.themes.filter((t) => t.id !== id) }));
          debounced("themes", {}, () => api.put("/studio/themes", { themes: get().themes }));
        },

        addContact: async (c) => {
          const created = await api.post<Contact>("/studio/contacts", c);
          set((s) => ({ contacts: [created, ...s.contacts] }));
        },
        updateContact: (id, p) => {
          set((s) => ({ contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...p } : c)) }));
          const { name, phone, company, tags } = p;
          debounced("contact:" + id, Object.fromEntries(Object.entries({ name, phone, company, tags }).filter(([, v]) => v !== undefined)),
            (m) => api.patch(`/studio/contacts/${id}`, m));
        },
        deleteContact: (id) => {
          set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) }));
          void track(api.del(`/studio/contacts/${id}`));
        },
        addAutomation: (a) => {
          set((s) => ({ automations: [a, ...s.automations] }));
          void track(api.post("/studio/automations", {
            id: a.id, name: a.name, enabled: a.enabled, formId: a.formId, conditionRef: a.conditionRef ?? null,
            conditionValue: a.conditionValue ?? null, action: a.action, actionValue: a.actionValue,
          }), (e) => { set((s) => ({ automations: s.automations.filter((x) => x.id !== a.id) })); fail(e); });
        },
        updateAutomation: (id, p) => {
          set((s) => ({ automations: s.automations.map((a) => (a.id === id ? { ...a, ...p } : a)) }));
          const { runs, ...rest } = p;
          void runs;
          debounced("automation:" + id, rest, (m) => api.patch(`/studio/automations/${id}`, m));
        },
        deleteAutomation: (id) => {
          set((s) => ({ automations: s.automations.filter((a) => a.id !== id) }));
          void track(api.del(`/studio/automations/${id}`));
        },
        acceptCookies: () => set({ cookieAccepted: true }),
      };
    },
    {
      name: "formora-ui-v2",
      // only harmless UI preferences are kept in the browser; account data lives on the server
      partialize: (s) => ({ activeWorkspaceId: s.activeWorkspaceId, cookieAccepted: s.cookieAccepted }),
    },
  ),
);

function demoResponses(form: Form, n: number): FormResponse[] {
  const out: FormResponse[] = [];
  const names = ["Ava Patel", "Liam Chen", "Noah Garcia", "Mia Rossi", "Zoe Kim", "Omar Haddad", "Ivy Novak", "Leo Sato"];
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  for (let i = 0; i < n; i++) {
    const answers: FormResponse["answers"] = {};
    const reached: string[] = [];
    const completed = Math.random() > 0.35;
    const stopAt = completed ? form.pages.length : Math.max(1, Math.floor(Math.random() * form.pages.length));
    form.pages.slice(0, stopAt).forEach((p) => {
      reached.push(p.id);
      for (const f of p.fields) {
        const name = pick(names);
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
    const dur = 30000 + Math.floor(Math.random() * 150000);
    out.push({
      id: uid("demo"), formId: form.id, startedAt, completed,
      submittedAt: completed ? startedAt + dur : undefined,
      durationMs: completed ? dur : undefined,
      answers, reached, lang: "en", hidden: {}, vars: {},
      device: Math.random() > 0.55 ? "mobile" : "desktop",
    });
  }
  return out;
}

const noopSubscribe = () => () => {};
/** true once we're running in the browser (false while server-rendering) */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
