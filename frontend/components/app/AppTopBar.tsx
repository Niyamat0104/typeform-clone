"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, ChevronDown, LayoutGrid, LogOut, Palette, UserRound } from "lucide-react";
import { useStore } from "@/lib/store";
import { Logo } from "@/components/landing/Logo";

function Menu({ open, onClose, children, align = "left" }: { open: boolean; onClose: () => void; children: React.ReactNode; align?: "left" | "right" }) {
  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className={`absolute z-50 mt-2 w-64 overflow-hidden rounded-xl bg-white text-ink shadow-xl ring-1 ring-black/5 ${align === "right" ? "right-0" : "left-0"}`} role="menu" onClick={onClose}>
        {children}
      </div>
    </>
  );
}

const item = "flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] hover:bg-lilac";

/** Top bar: logo and organization on the left; shortcuts, plans and the account menu on the right. */
export function AppTopBar() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const org = useStore((s) => s.org);
  const logout = useStore((s) => s.logout);
  const [orgMenu, setOrgMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  if (!user) return null;
  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-night px-4 text-white md:px-6">
      <div className="flex items-center gap-3">
        <Link href="/forms" aria-label="Home"><Logo className="scale-90" /></Link>
        <div className="relative">
          <button onClick={() => setOrgMenu((v) => !v)} aria-haspopup="menu" aria-expanded={orgMenu} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-orchid text-[13px] font-semibold text-aubergine">{org.name.charAt(0).toUpperCase()}</span>
            <span className="hidden max-w-[180px] truncate text-[14px] md:inline">{org.name}</span>
            <ChevronDown size={16} />
          </button>
          <Menu open={orgMenu} onClose={() => setOrgMenu(false)}>
            <div className="border-b border-line px-4 py-3"><p className="text-[14px] font-semibold">{org.name}</p><p className="text-[12px] capitalize text-ink/55">{org.plan} plan</p></div>
            <Link href="/settings/organization" className={item}><Building2 size={16} /> Organization settings</Link>
          </Menu>
        </div>
      </div>

      <nav className="flex items-center gap-1 text-[14px]" aria-label="Shortcuts">
        <Link href="/automations" className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-white/10 md:flex"><LayoutGrid size={16} /> Integrations</Link>
        <Link href="/settings/organization#brand-kit" className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-white/10 md:flex"><Palette size={16} /> Brand kit</Link>
        <Link href="/settings/organization#plans" className="mx-1 rounded-lg bg-orchid px-3.5 py-1.5 font-medium text-aubergine hover:opacity-90">View plans</Link>
        <div className="relative">
          <button onClick={() => setUserMenu((v) => !v)} aria-label="Account menu" aria-haspopup="menu" aria-expanded={userMenu} className="flex h-8 w-8 items-center justify-center rounded-full bg-orchid text-[13px] font-semibold text-aubergine">{initials}</button>
          <Menu open={userMenu} onClose={() => setUserMenu(false)} align="right">
            <div className="border-b border-line px-4 py-3"><p className="text-[14px] font-semibold">{user.name}</p><p className="text-[12px] text-ink/55">{user.email}</p></div>
            <Link href="/settings/account" className={item}><UserRound size={16} /> Account settings</Link>
            <button onClick={async () => { await logout(); router.push("/"); }} className={item}><LogOut size={16} /> Log out</button>
          </Menu>
        </div>
      </nav>
    </header>
  );
}
