"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button, Label, Toggle, inputCls } from "@/components/ui/ui";

export default function Account() {
  const router = useRouter();
  const { user, updateUser, logout } = useStore();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [pw, setPw] = useState({ cur: "", next: "" });
  const [msg, setMsg] = useState("");
  if (!user) return null;
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2000); };
  const prefs = user.prefs;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="flex items-center justify-between"><div><h1 className="text-[28px] font-bold">Account settings</h1><p className="text-[14px] text-ink/55">Your personal login details and preferences.</p></div>
        {msg && <span className="flex items-center gap-1 text-[13px] text-emerald-600"><Check size={14} /> {msg}</span>}</div>

      <section className="space-y-4 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-[17px] font-semibold">Profile</h2>
        <div><Label>Username</Label><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><Label>Email</Label><input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <Button disabled={!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)} onClick={() => { updateUser({ name: name.trim(), email: email.trim() }); flash("Profile saved"); }}>Save changes</Button>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-[17px] font-semibold">Change password</h2>
        <div><Label>Current password</Label><input type="password" className={inputCls} value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} autoComplete="current-password" /></div>
        <div><Label>New password</Label><input type="password" className={inputCls} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></div>
        <Button variant="secondary" disabled={!pw.cur || pw.next.length < 8} onClick={() => { setPw({ cur: "", next: "" }); flash("Password updated (demo: not stored)"); }}>Update password</Button>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-[17px] font-semibold">Email marketing preferences</h2>
        <Toggle label="Product updates" hint="New features and improvements" checked={prefs.product} onChange={(v) => updateUser({ prefs: { ...prefs, product: v } })} />
        <Toggle label="Tips & tutorials" hint="How to get more from your forms" checked={prefs.tips} onChange={(v) => updateUser({ prefs: { ...prefs, tips: v } })} />
        <Toggle label="Newsletter" checked={prefs.newsletter} onChange={(v) => updateUser({ prefs: { ...prefs, newsletter: v } })} />
      </section>

      <Button variant="secondary" onClick={() => { logout(); router.push("/"); }}>Log out</Button>
    </div>
  );
}
