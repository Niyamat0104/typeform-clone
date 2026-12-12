"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Building2, ChevronDown, FileText, LogOut, Plus, Settings, UserRound, Users, Workflow, Check, Pencil, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { SyncToast } from "./SyncStatus";
import { Logo } from "@/components/landing/Logo";
import { cn, Modal, Button, inputCls } from "@/components/ui/ui";

const nav = [
  { href: "/forms", label: "Forms", icon: FileText },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/automations", label: "Automations", icon: Workflow },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const status = useBoot();
  const router = useRouter();
  const path = usePathname();
  const user = useStore((s) => s.user);
  const org = useStore((s) => s.org);
  const logout = useStore((s) => s.logout);
  const { workspaces, activeWorkspaceId, setActiveWorkspace, addWorkspace, renameWorkspace, deleteWorkspace } = useStore();
  const [menu, setMenu] = useState(false);
  const [wsModal, setWsModal] = useState<{ id?: string; name: string } | null>(null);

  useEffect(() => {
    if (status === "anon") router.replace("/login");
    else if (status === "ready" && user && !user.onboardingCompletedAt) router.replace("/onboarding");
  }, [status, user, router]);

  if (status !== "ready" || !user || !user.onboardingCompletedAt) return <div className="min-h-screen bg-paper" />;
  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-night px-4 text-white md:px-6">
        <Link href="/forms" aria-label="Home"><Logo className="scale-90" /></Link>
        <div className="relative">
          <button onClick={() => setMenu((v) => !v)} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10" aria-haspopup="menu" aria-expanded={menu}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orchid text-[13px] font-semibold text-aubergine">{initials}</span>
            <span className="hidden text-[14px] md:inline">{org.name}</span>
            <ChevronDown size={16} />
          </button>
          {menu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />
              <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl bg-white text-ink shadow-xl ring-1 ring-black/5" role="menu">
                <div className="border-b border-line px-4 py-3">
                  <p className="text-[14px] font-semibold">{user.name}</p>
                  <p className="text-[12px] text-ink/55">{user.email}</p>
                </div>
                <MenuLink href="/settings/account" icon={UserRound} onClick={() => setMenu(false)}>Account settings</MenuLink>
                <MenuLink href="/settings/organization" icon={Building2} onClick={() => setMenu(false)}>Organization settings</MenuLink>
                <button onClick={async () => { await logout(); router.push("/"); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] hover:bg-lilac">
                  <LogOut size={16} /> Log out
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="shrink-0 border-b border-line bg-white md:w-64 md:border-b-0 md:border-r">
          <div className="p-4">
            <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-ink/45">Workspaces</p>
            <ul className="space-y-0.5">
              {workspaces.map((w) => (
                <li key={w.id} className="group flex items-center">
                  <button
                    onClick={() => { setActiveWorkspace(w.id); router.push("/forms"); }}
                    className={cn("flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-[14px]", w.id === activeWorkspaceId ? "bg-lilac font-medium text-plum-600" : "hover:bg-lilac/60")}
                  >
                    {w.id === activeWorkspaceId ? <Check size={14} /> : <span className="w-3.5" />}
                    <span className="truncate">{w.name}</span>
                  </button>
                  <button aria-label={`Rename ${w.name}`} onClick={() => setWsModal({ id: w.id, name: w.name })} className="hidden rounded p-1 text-ink/45 hover:bg-lilac group-hover:block"><Pencil size={13} /></button>
                </li>
              ))}
            </ul>
            <button onClick={() => setWsModal({ name: "" })} className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[14px] text-ink/60 hover:bg-lilac">
              <Plus size={14} /> New workspace
            </button>
          </div>
          <nav className="flex gap-1 border-t border-line p-4 md:flex-col">
            {nav.map((n) => {
              const on = path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px]", on ? "bg-plum-600 text-white" : "text-ink/75 hover:bg-lilac")}>
                  <n.icon size={16} /> {n.label}
                </Link>
              );
            })}
            <Link href="/settings/organization" className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px]", path.startsWith("/settings") ? "bg-plum-600 text-white" : "text-ink/75 hover:bg-lilac")}>
              <Settings size={16} /> Settings
            </Link>
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-8">{children}</main>
      </div>

      <SyncToast />
      <Modal
        open={!!wsModal}
        onClose={() => setWsModal(null)}
        title={wsModal?.id ? "Rename workspace" : "New workspace"}
        width="max-w-md"
        footer={
          <>
            {wsModal?.id && workspaces.length > 1 && (
              <Button variant="ghost" className="mr-auto text-red-600" onClick={() => { if (confirm("Delete this workspace and all its forms?")) { deleteWorkspace(wsModal.id!); setWsModal(null); } }}>
                <Trash2 size={14} /> Delete
              </Button>
            )}
            <Button variant="secondary" onClick={() => setWsModal(null)}>Cancel</Button>
            <Button
              disabled={!wsModal?.name.trim()}
              onClick={() => { if (wsModal?.id) renameWorkspace(wsModal.id, wsModal.name.trim()); else addWorkspace(wsModal!.name.trim()); setWsModal(null); }}
            >
              Save
            </Button>
          </>
        }
      >
        <input autoFocus className={inputCls} value={wsModal?.name ?? ""} onChange={(e) => setWsModal((m) => m && { ...m, name: e.target.value })} placeholder="Workspace name" />
      </Modal>
    </div>
  );
}

function MenuLink({ href, icon: Icon, children, onClick }: { href: string; icon: typeof Settings; children: React.ReactNode; onClick: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-3 px-4 py-2.5 text-[14px] hover:bg-lilac">
      <Icon size={16} /> {children}
    </Link>
  );
}
