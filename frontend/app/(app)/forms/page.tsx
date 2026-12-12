"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BarChart3, Copy, ExternalLink, FilePlus2, LayoutGrid, List, MoreHorizontal, Pencil, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { RailLayout } from "@/components/app/RailLayout";
import { WorkspaceRail } from "@/components/app/WorkspaceRail";
import { useLive } from "@/lib/useSession";
import { Button, Chip, Empty, Modal, cn, copyText, inputCls } from "@/components/ui/ui";
import { generateForm } from "@/lib/ai";
import { newForm } from "@/lib/formFactory";
import type { Form } from "@/lib/types";

const TEMPLATES = [
  { label: "Lead generation", prompt: "A lead generation form" },
  { label: "Customer feedback", prompt: "A customer feedback survey" },
  { label: "Event registration", prompt: "An event registration form" },
  { label: "Job application", prompt: "A job application form" },
  { label: "Order form", prompt: "An order form" },
  { label: "Quiz", prompt: "A fun quiz" },
];

export default function FormsPage() {
  const router = useRouter();
  const { forms, responses, activeWorkspaceId, workspaces, deleteForm, duplicateForm, createBlankForm, addForm } = useStore();
  useLive();
  const ws = workspaces.find((w) => w.id === activeWorkspaceId);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState<"updated" | "name" | "responses">("updated");
  const [create, setCreate] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    responses.forEach((r) => r.completed && (m[r.formId] = (m[r.formId] ?? 0) + 1));
    return m;
  }, [responses]);

  const list = forms
    .filter((f) => f.workspaceId === activeWorkspaceId && f.title.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort === "name" ? a.title.localeCompare(b.title) : sort === "responses" ? (counts[b.id] ?? 0) - (counts[a.id] ?? 0) : b.updatedAt - a.updatedAt);

  const fromTemplate = (prompt: string) => {
    const { form } = generateForm(newForm(activeWorkspaceId), prompt);
    addForm(form);
    router.push(`/forms/${form.id}/create`);
  };

  return (
    <RailLayout rail={<WorkspaceRail />}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold">{ws?.name ?? "Forms"}</h1>
          <p className="text-[14px] text-ink/55">{list.length} form{list.length === 1 ? "" : "s"}</p>
        </div>
        <Button onClick={() => setCreate(true)}><Plus size={16} /> Create form</Button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 md:max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <input className={cn(inputCls, "pl-9")} placeholder="Search forms" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={cn(inputCls, "w-auto")}>
          <option value="updated">Last updated</option>
          <option value="name">Name</option>
          <option value="responses">Most responses</option>
        </select>
        <div className="ml-auto flex rounded-lg border border-line bg-white p-0.5">
          {(["grid", "list"] as const).map((v) => (
            <button key={v} aria-label={`${v} view`} onClick={() => setView(v)} className={cn("rounded-md p-1.5", view === v ? "bg-lilac text-plum-600" : "text-ink/50")}>
              {v === "grid" ? <LayoutGrid size={16} /> : <List size={16} />}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {list.length === 0 ? (
          <Empty icon={<FilePlus2 size={36} />} title={q ? "No forms match your search" : "Your workspace is empty"}>
            {q ? "Try a different search." : "Create your first form with AI or start from scratch."}
            {!q && <div className="mt-5"><Button onClick={() => setCreate(true)}><Plus size={16} /> Create form</Button></div>}
          </Empty>
        ) : (
          <div className={view === "grid" ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-2"}>
            {list.map((f) => (
              <FormCard key={f.id} form={f} count={counts[f.id] ?? 0} view={view} menuOpen={menu === f.id}
                setMenu={(o) => setMenu(o ? f.id : null)}
                onDelete={() => { if (confirm(`Delete “${f.title}” and its responses?`)) deleteForm(f.id); }}
                onDuplicate={() => { const id = duplicateForm(f.id); if (id) router.push(`/forms/${id}/create`); }} />
            ))}
          </div>
        )}
      </div>

      <Modal open={create} onClose={() => setCreate(false)} title="Create a new form" width="max-w-2xl">
        <div className="grid gap-4 sm:grid-cols-2">
          <button onClick={() => router.push("/forms/create")} className="group rounded-2xl bg-aubergine p-6 text-left text-white transition hover:shadow-xl">
            <Sparkles className="text-orchid" />
            <h3 className="mt-4 text-[18px] font-semibold">Create with AI</h3>
            <p className="mt-1 text-[14px] text-white/70">Describe the form you need and we&apos;ll draft the questions and logic.</p>
          </button>
          <button onClick={() => { const id = createBlankForm(); router.push(`/forms/${id}/create`); }} className="group rounded-2xl border border-line bg-white p-6 text-left transition hover:border-plum-500 hover:shadow-lg">
            <FilePlus2 className="text-plum-600" />
            <h3 className="mt-4 text-[18px] font-semibold">Start from scratch</h3>
            <p className="mt-1 text-[14px] text-ink/60">Build question by question in the form builder.</p>
          </button>
        </div>
        <h4 className="mb-3 mt-6 text-[12px] font-semibold uppercase tracking-wide text-ink/50">Or start from a template</h4>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button key={t.label} onClick={() => fromTemplate(t.prompt)} className="rounded-full border border-line px-4 py-2 text-[14px] hover:border-plum-500 hover:bg-lilac">{t.label}</button>
          ))}
        </div>
      </Modal>
    </RailLayout>
  );
}

function FormCard({ form, count, view, menuOpen, setMenu, onDelete, onDuplicate }: {
  form: Form; count: number; view: "grid" | "list"; menuOpen: boolean; setMenu: (o: boolean) => void; onDelete: () => void; onDuplicate: () => void;
}) {
  const t = form.theme;
  const href = `/forms/${form.id}/create`;
  const menu = menuOpen && (
    <>
      <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
      <div className="absolute right-2 top-10 z-40 w-48 overflow-hidden rounded-xl bg-white py-1 text-[14px] shadow-xl ring-1 ring-black/5" role="menu">
        <Link href={href} className="flex items-center gap-2 px-3 py-2 hover:bg-lilac"><Pencil size={14} /> Edit</Link>
        <Link href={`/forms/${form.id}/results`} className="flex items-center gap-2 px-3 py-2 hover:bg-lilac"><BarChart3 size={14} /> Results</Link>
        <button onClick={onDuplicate} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac"><Copy size={14} /> Duplicate</button>
        {form.status === "published" && (
          <>
            <button onClick={() => { copyText(`${location.origin}/f/${form.share.slug}`); setMenu(false); }} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac"><Copy size={14} /> Copy link</button>
            <a href={`/f/${form.share.slug}`} target="_blank" className="flex items-center gap-2 px-3 py-2 hover:bg-lilac"><ExternalLink size={14} /> Open live form</a>
          </>
        )}
        <button onClick={onDelete} className="flex w-full items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50"><Trash2 size={14} /> Delete</button>
      </div>
    </>
  );
  const thumb = (
    <div className="flex h-full w-full flex-col justify-center gap-1.5 px-5" style={{ background: t.background, fontFamily: t.font }}>
      <span className="text-[11px]" style={{ color: t.answer }}>1 →</span>
      <span className="line-clamp-2 text-[15px] font-semibold leading-tight" style={{ color: t.question }}>{form.pages[0]?.fields[0]?.title}</span>
      <span className="mt-1 h-0.5 w-2/3" style={{ background: t.answer, opacity: 0.5 }} />
    </div>
  );
  if (view === "list")
    return (
      <div className="relative flex items-center gap-4 rounded-xl border border-line bg-white p-3 transition hover:shadow-md">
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
    <div className="relative overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-lg">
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
