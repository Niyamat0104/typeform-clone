"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BarChart3, CalendarDays, Copy, EyeOff, ExternalLink, FilePlus2, Globe, LayoutGrid, List as ListIcon, MoreHorizontal, Pencil, Plus, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { RailLayout } from "@/components/app/RailLayout";
import { WorkspaceRail } from "@/components/app/WorkspaceRail";
import { useLive } from "@/lib/useSession";
import { Chip, Empty, cn, copyText } from "@/components/ui/ui";
import { generateForm } from "@/lib/ai";
import { newForm } from "@/lib/formFactory";
import type { Form } from "@/lib/types";

const SUGGESTIONS = [
  { text: "Use short role-specific questions to assess candidates’ problem-solving, communication, and practical skills before interviews.", prompt: "A job application form with short skills questions" },
  { text: "Invite students to share portfolios, standout achievements, and the roles they’re seeking for internships, events, or creative opportunities.", prompt: "A student portfolio submission form" },
];

export default function FormsPage() {
  const router = useRouter();
  const { forms, responses, contacts, activeWorkspaceId, workspaces, deleteForm, duplicateForm, addForm, automations, updateForm } = useStore();
  useLive();
  const ws = workspaces.find((w) => w.id === activeWorkspaceId);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"grid" | "list">("list");
  const [sort, setSort] = useState<"created" | "updated" | "name" | "responses">("created");
  const [menu, setMenu] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<number[]>([]);

  const stats = useMemo(() => {
    const m: Record<string, { done: number; starts: number; contacts: number; hooks: number }> = {};
    const get = (id: string) => (m[id] ??= { done: 0, starts: 0, contacts: 0, hooks: 0 });
    responses.forEach((r) => { const x = get(r.formId); x.starts++; if (r.completed) x.done++; });
    contacts.forEach((c) => { get(c.formId).contacts++; });
    automations.forEach((a) => { if (a.enabled) get(a.formId).hooks++; });
    return m;
  }, [responses, contacts, automations]);

  const done = (id: string) => stats[id]?.done ?? 0;
  const list = forms
    .filter((f) => f.workspaceId === activeWorkspaceId && f.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort === "name" ? a.title.localeCompare(b.title) : sort === "responses" ? done(b.id) - done(a.id) : sort === "updated" ? b.updatedAt - a.updatedAt : b.createdAt - a.createdAt);

  const fromPrompt = (prompt: string) => {
    const { form } = generateForm(newForm(activeWorkspaceId), prompt);
    addForm(form);
    router.push(`/forms/${form.id}/create`);
  };
  const open = (id: string) => router.push(`/forms/${id}/create`);

  return (
    <RailLayout rail={<WorkspaceRail q={q} setQ={setQ} />}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <div className="flex items-center gap-3">
          <h1 className="text-[28px] font-normal">{ws?.name ?? "Forms"}</h1>
          <Link href="/settings/organization" aria-label="Workspace settings" className="rounded-lg p-1.5 text-ink/60 hover:bg-line/50"><MoreHorizontal size={18} /></Link>
          <Link href="/settings/organization#members" className="flex items-center gap-2 rounded-lg px-3 py-2 text-[15px] text-ink/70 hover:bg-line/50"><UserPlus size={17} /> Invite</Link>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-[14px] text-ink/70">
            <CalendarDays size={16} />
            <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="bg-transparent pr-1 outline-none">
              <option value="created">Date created</option>
              <option value="updated">Last updated</option>
              <option value="name">Name</option>
              <option value="responses">Most responses</option>
            </select>
          </label>
          <div className="flex rounded-xl border border-line bg-paper p-0.5 text-[14px]">
            {(["list", "grid"] as const).map((v) => (
              <button key={v} aria-label={`${v} view`} aria-pressed={view === v} onClick={() => setView(v)}
                className={cn("flex items-center gap-2 rounded-lg px-3 py-1.5 capitalize", view === v ? "bg-surface text-ink shadow-sm" : "text-ink/60")}>
                {v === "grid" ? <LayoutGrid size={16} /> : <ListIcon size={16} />} {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {SUGGESTIONS.map((sug, i) => !dismissed.includes(i) && (
          <div key={i} className="relative flex gap-4 rounded-xl bg-surface p-4 pr-10">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lilac text-plum-600"><Sparkles size={16} /></span>
            <div>
              <p className="text-[15px] leading-snug text-ink/80">{sug.text}</p>
              <button onClick={() => fromPrompt(sug.prompt)} className="mt-3 rounded-lg border border-line px-3 py-1.5 text-[14px] hover:bg-lilac">Create form</button>
            </div>
            <button aria-label="Dismiss suggestion" onClick={() => setDismissed((d) => [...d, i])} className="absolute right-3 top-3 rounded p-1 text-ink/55 hover:bg-line/50"><X size={16} /></button>
          </div>
        ))}
      </div>

      <div className="mt-6">
        {list.length === 0 ? (
          <Empty icon={<FilePlus2 size={36} />} title={q ? "No forms match your search" : "Your workspace is empty"}>
            {q ? "Try a different search." : "Create your first form with AI or start from scratch."}
            {!q && <div className="mt-5"><Link href="/forms/create" className="inline-flex items-center gap-2 rounded-lg bg-night px-4 py-2.5 text-[14px] font-medium text-white"><Plus size={16} /> Create form</Link></div>}
          </Empty>
        ) : view === "list" ? (
          <>
            <div className="hidden grid-cols-[1fr_90px_100px_100px_120px_110px_40px] items-center gap-2 px-4 pb-3 text-[15px] text-ink/70 md:grid">
              <span /><span className="text-center">Contacts</span><span className="text-center">Responses</span><span className="text-center">Completed</span><span className="text-center">Updated</span><span className="text-center">Integrations</span><span />
            </div>
            <div className="flex flex-col gap-2">
              {list.map((f) => (
                <FormRow key={f.id} form={f} st={stats[f.id]} menuOpen={menu === f.id} setMenu={(o) => setMenu(o ? f.id : null)} onOpen={() => open(f.id)}
                  onDelete={() => { if (confirm(`Delete “${f.title}” and its responses?`)) deleteForm(f.id); }}
                  onDuplicate={() => { const id = duplicateForm(f.id); if (id) router.push(`/forms/${id}/create`); }}
                  onToggle={() => updateForm(f.id, (x) => { x.status = x.status === "published" ? "draft" : "published"; })} />
              ))}
            </div>
          </>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((f) => (
              <FormCard key={f.id} form={f} count={done(f.id)} view="grid" menuOpen={menu === f.id}
                setMenu={(o) => setMenu(o ? f.id : null)}
                onDelete={() => { if (confirm(`Delete “${f.title}” and its responses?`)) deleteForm(f.id); }}
                onDuplicate={() => { const id = duplicateForm(f.id); if (id) router.push(`/forms/${id}/create`); }}
                  onToggle={() => updateForm(f.id, (x) => { x.status = x.status === "published" ? "draft" : "published"; })} />
            ))}
          </div>
        )}
      </div>
    </RailLayout>
  );
}

function FormRow({ form, st, menuOpen, setMenu, onOpen, onDelete, onDuplicate, onToggle }: {
  form: Form; st?: { done: number; starts: number; contacts: number; hooks: number }; menuOpen: boolean; setMenu: (o: boolean) => void; onOpen: () => void; onDelete: () => void; onDuplicate: () => void; onToggle: () => void;
}) {
  const s = st ?? { done: 0, starts: 0, contacts: 0, hooks: 0 };
  const rate = s.starts ? `${Math.round((s.done / s.starts) * 100)}%` : "–";
  const bg = form.theme.background;
  return (
    <div className="relative">
      <div className="grid cursor-pointer grid-cols-[1fr_auto] items-center gap-2 rounded-xl bg-surface px-3 py-3 transition hover:shadow-md md:grid-cols-[1fr_90px_100px_100px_120px_110px_40px]">
        <button onClick={onOpen} className="flex min-w-0 items-center gap-4 text-left">
          <span className="h-9 w-9 shrink-0 rounded-lg" style={{ backgroundColor: bg }} aria-hidden />
          <span className="min-w-0"><span className="block truncate text-[15px] font-medium">{form.title}</span>
            <span className="block text-[12px] text-ink/50">{form.status === "published" ? "Published" : "Draft"}</span></span>
        </button>
        <span className="hidden text-center text-[15px] md:block">{s.contacts}</span>
        <span className="hidden text-center text-[15px] md:block">{s.done}</span>
        <span className="hidden text-center text-[15px] md:block">{rate}</span>
        <span className="hidden text-center text-[15px] md:block">{new Date(form.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
        <span className="hidden justify-center md:flex"><Link href={`/forms/${form.id}/connect`} aria-label="Integrations" className="rounded-lg p-1.5 text-ink/60 hover:bg-lilac"><LayoutGrid size={17} />{s.hooks > 0 && <span className="sr-only">{s.hooks} active</span>}</Link></span>
        <button aria-label="Form menu" onClick={() => setMenu(!menuOpen)} className="rounded-md p-1.5 hover:bg-lilac"><MoreHorizontal size={18} /></button>
      </div>
      {menuOpen && <FormMenu form={form} setMenu={setMenu} onDelete={onDelete} onDuplicate={onDuplicate} onToggle={onToggle} />}
    </div>
  );
}

function FormMenu({ form, setMenu, onDelete, onDuplicate, onToggle }: { form: Form; setMenu: (o: boolean) => void; onDelete: () => void; onDuplicate: () => void; onToggle: () => void }) {
  const href = `/forms/${form.id}/create`;
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
      <div className="absolute right-2 top-12 z-40 w-48 overflow-hidden rounded-xl bg-surface py-1 text-[14px] shadow-xl ring-1 ring-black/5" role="menu">
        <Link href={href} className="flex items-center gap-2 px-3 py-2 hover:bg-lilac"><Pencil size={14} /> Edit</Link>
        <Link href={`/forms/${form.id}/results`} className="flex items-center gap-2 px-3 py-2 hover:bg-lilac"><BarChart3 size={14} /> Results</Link>
        <button onClick={onDuplicate} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac"><Copy size={14} /> Duplicate</button>
        {form.status === "published" && (
          <>
            <button onClick={() => { copyText(`${location.origin}/f/${form.share.slug}`); setMenu(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac"><Copy size={14} /> Copy link</button>
            <a href={`/f/${form.share.slug}`} target="_blank" className="flex items-center gap-2 px-3 py-2 hover:bg-lilac"><ExternalLink size={14} /> Open live form</a>
          </>
        )}
        <button onClick={() => { onToggle(); setMenu(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac">{form.status === "published" ? <><EyeOff size={14} /> Unpublish</> : <><Globe size={14} /> Publish</>}</button>
        <button onClick={onDelete} className="flex w-full items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50"><Trash2 size={14} /> Delete</button>
      </div>
    </>
  );
}

function FormCard({ form, count, view, menuOpen, setMenu, onDelete, onDuplicate, onToggle }: {
  form: Form; count: number; view: "grid" | "list"; menuOpen: boolean; setMenu: (o: boolean) => void; onDelete: () => void; onDuplicate: () => void; onToggle: () => void;
}) {
  const t = form.theme;
  const href = `/forms/${form.id}/create`;
  const menu = menuOpen && <FormMenu form={form} setMenu={setMenu} onDelete={onDelete} onDuplicate={onDuplicate} onToggle={onToggle} />;
  const thumb = (
    <div className="flex h-full w-full flex-col justify-center gap-1.5 px-5" style={{ background: t.background, fontFamily: t.font }}>
      <span className="text-[11px]" style={{ color: t.answer }}>1 →</span>
      <span className="line-clamp-2 text-[15px] font-semibold leading-tight" style={{ color: t.question }}>{form.pages[0]?.fields[0]?.title}</span>
      <span className="mt-1 h-0.5 w-2/3" style={{ background: t.answer, opacity: 0.5 }} />
    </div>
  );
  if (view === "list")
    return (
      <div className="relative flex items-center gap-4 rounded-xl border border-line bg-surface p-3 transition hover:shadow-md">
        <Link href={href} className="h-14 w-24 shrink-0 overflow-hidden rounded-lg">{thumb}</Link>
        <Link href={href} className="min-w-0 flex-1"><p className="truncate font-medium">{form.title}</p>
          <p className="text-[12px] text-ink/50">Updated {new Date(form.updatedAt).toLocaleDateString()}</p></Link>
        <Chip tone={form.status === "published" ? "green" : "gray"}>{form.status === "published" ? "Published" : "Draft"}</Chip>
        <span className="w-24 text-right text-[13px] text-ink/60">{count} response{count === 1 ? "" : "s"}</span>
        <button aria-label="Form menu" onClick={() => setMenu(!menuOpen)} className="rounded-md p-1.5 hover:bg-lilac"><MoreHorizontal size={18} /></button>
        {menu}
      </div>
    );
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-surface transition hover:shadow-lg">
      <Link href={href} className="block h-36 overflow-hidden">{thumb}</Link>
      <div className="flex items-start justify-between gap-2 p-4">
        <Link href={href} className="min-w-0">
          <p className="truncate font-semibold">{form.title}</p>
          <p className="mt-0.5 text-[13px] text-ink/55">{count} response{count === 1 ? "" : "s"} · {new Date(form.updatedAt).toLocaleDateString()}</p>
        </Link>
        <div className="flex items-center gap-1">
          <Chip tone={form.status === "published" ? "green" : "gray"}>{form.status === "published" ? "Live" : "Draft"}</Chip>
          <button aria-label="Form menu" onClick={() => setMenu(!menuOpen)} className="rounded-md p-1 hover:bg-lilac"><MoreHorizontal size={18} /></button>
        </div>
      </div>
      {menu}
    </div>
  );
}
