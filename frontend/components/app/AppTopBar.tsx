"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, ChevronDown, LayoutGrid, LogOut, Moon, Palette, Sparkles, Sun, UserRound } from "lucide-react";
import { useColorMode } from "@/lib/colorMode";
import { useStore } from "@/lib/store";
import { Logo } from "@/components/landing/Logo";

function Menu({ open, onClose, children, align = "left", wide }: { open: boolean; onClose: () => void; children: React.ReactNode; align?: "left" | "right"; wide?: boolean }) {
  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className={`absolute z-50 mt-2 overflow-hidden rounded-2xl bg-surface text-ink shadow-xl ring-1 ring-black/5 ${wide ? "w-[320px]" : "w-64"} ${align === "right" ? "right-0" : "left-0"}`} role="menu" onClick={onClose}>
        {children}
      </div>
    </>
  );
}

const item = "flex w-full items-center gap-3 px-4 py-2.5 text-left text-[14px] hover:bg-lilac";

/** Top bar: logo and organization on the left; shortcuts, plans and the account menu on the right. */
export function AppTopBar({ aiOpen = false, onOpenAi }: { aiOpen?: boolean; onOpenAi?: () => void }) {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const org = useStore((s) => s.org);
  const logout = useStore((s) => s.logout);
  const { dark, setDark } = useColorMode();
  const [orgMenu, setOrgMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  if (!user) return null;
  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-surface px-4 text-ink md:px-6">
      <div className="flex items-center gap-3">
        <Link href="/forms" aria-label="Home" className={aiOpen ? "2xl:hidden" : ""}><Logo className="scale-90 text-ink" /></Link>
        <div className="relative">
          <button onClick={() => setOrgMenu((v) => !v)} aria-haspopup="menu" aria-expanded={orgMenu} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-paper">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orchid text-[13px] font-semibold text-aubergine">{org.name.charAt(0).toUpperCase()}</span>
            <span className="hidden max-w-[180px] truncate text-[14px] md:inline">{org.name}</span>
            <ChevronDown size={16} />
          </button>
          <Menu open={orgMenu} onClose={() => setOrgMenu(false)} wide>
            <p className="px-5 pb-1 pt-4 text-[15px] font-semibold">Organization</p>
            <Link href="/settings/organization" className={item}>Admin settings</Link>
            <Link href="/settings/organization#members" className={item}>Org members</Link>
            <Link href="/settings/organization#plans" className={item}>Plan &amp; billing</Link>
            <span className={item + " cursor-not-allowed opacity-50"} aria-disabled>Developer apps <span className="ml-auto text-[11px]">Soon</span></span>
            <p className="mt-2 border-t border-line px-5 pb-2 pt-4 text-[15px] font-semibold">All organizations</p>
            <Link href="/settings/organization" className="mx-3 mb-3 flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-lilac">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orchid text-[15px] font-semibold text-aubergine">{org.name.charAt(0).toUpperCase()}</span>
              <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="truncate text-[14px]">{org.name}</span><span className="rounded-md border border-line px-1.5 text-[11px] text-ink/60">Owner</span></span>
                <span className="block text-[13px] capitalize text-ink/60">{org.plan} plan · {org.members.length + 1} member{org.members.length ? "s" : ""}</span></span>
            </Link>
          </Menu>
        </div>
      </div>

      <nav className="flex items-center gap-1 text-[14px]" aria-label="Shortcuts">
        {!aiOpen && onOpenAi && <button onClick={onOpenAi} className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-paper 2xl:flex"><Sparkles size={16} /> Askly AI</button>}
        <Link href="/automations" className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-paper md:flex"><LayoutGrid size={16} /> Integrations</Link>
        <Link href="/settings/organization#brand-kit" className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 hover:bg-paper md:flex"><Palette size={16} /> Brand kit</Link>
                <div className="relative">
          <button onClick={() => setUserMenu((v) => !v)} aria-label="Account menu" aria-haspopup="menu" aria-expanded={userMenu} className="flex h-8 w-8 items-center justify-center rounded-full bg-orchid text-[13px] font-semibold text-aubergine">{initials}</button>
          <Menu open={userMenu} onClose={() => setUserMenu(false)} align="right">
            <div className="border-b border-line px-4 py-3"><p className="text-[14px] font-semibold">{user.name}</p><p className="text-[12px] text-ink/55">{user.email}</p></div>
            <Link href="/settings/account" className={item}><UserRound size={16} /> Account settings</Link>
            <button onClick={(e) => { e.stopPropagation(); setDark(!dark); }} className={item} role="menuitemcheckbox" aria-checked={dark}>{dark ? <Sun size={16} /> : <Moon size={16} />} {dark ? "Light mode" : "Dark mode"}</button>
            <button onClick={async () => { await logout(); router.push("/"); }} className={item}><LogOut size={16} /> Log out</button>
          </Menu>
        </div>
      </nav>
    </header>
  );
}
