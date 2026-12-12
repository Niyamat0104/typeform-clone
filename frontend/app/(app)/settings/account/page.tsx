"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button, Label, Toggle, inputCls } from "@/components/ui/ui";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { ApiError } from "@/lib/api";
import { ColorModePicker } from "@/components/ui/ColorMode";

export default function Account() {
  const router = useRouter();
  const { user, updateUser, logout, saveProfile, changePassword } = useStore();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [pw, setPw] = useState({ cur: "", next: "" });
  const [emailPw, setEmailPw] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const run = async (fn: () => Promise<void>, ok: string) => {
    setErr("");
    try { await fn(); flash(ok); } catch (e) { setErr(e instanceof ApiError ? e.message : "Something went wrong"); }
  };
  if (!user) return null;
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2000); };
  const prefs = user.prefs;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="flex items-center justify-between"><div><h1 className="text-[28px] font-bold">Account settings</h1><p className="text-[14px] text-ink/55">Your personal login details and preferences.</p></div>
        {msg && <span className="flex items-center gap-1 text-[13px] text-emerald-600"><Check size={14} /> {msg}</span>}</div>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-[17px] font-semibold">Profile</h2>
        <div><Label>Username</Label><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><Label>Email</Label><input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {email.trim().toLowerCase() !== user.email && (
          <div><Label>Current password (needed to change your email)</Label><PasswordInput value={emailPw} onChange={(e) => setEmailPw(e.target.value)} autoComplete="current-password" /></div>
        )}
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <Button
          disabled={!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (email.trim().toLowerCase() !== user.email && !emailPw)}
          onClick={() => run(async () => {
            const changedEmail = email.trim().toLowerCase() !== user.email;
            await saveProfile({ name: name.trim(), ...(changedEmail ? { email: email.trim(), current_password: emailPw } : {}) });
            setEmailPw("");
          }, "Profile saved")}
        >Save changes</Button>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <div><h2 className="text-[17px] font-semibold">Appearance</h2><p className="text-[13px] text-ink/55">Choose light or dark, or follow your device. Saved on this browser.</p></div>
        <ColorModePicker />
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-[17px] font-semibold">Change password</h2>
        <div><Label>Current password</Label><PasswordInput value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} autoComplete="current-password" /></div>
        <div><Label>New password</Label><PasswordInput value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></div>
        <Button variant="secondary" disabled={!pw.cur || pw.next.length < 8} onClick={() => run(async () => { await changePassword(pw.cur, pw.next); setPw({ cur: "", next: "" }); }, "Password updated. Other devices were signed out.")}>Update password</Button>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-[17px] font-semibold">Email marketing preferences</h2>
        <Toggle label="Product updates" hint="New features and improvements" checked={prefs.product} onChange={(v) => updateUser({ prefs: { ...prefs, product: v } })} />
        <Toggle label="Tips & tutorials" hint="How to get more from your forms" checked={prefs.tips} onChange={(v) => updateUser({ prefs: { ...prefs, tips: v } })} />
        <Toggle label="Newsletter" checked={prefs.newsletter} onChange={(v) => updateUser({ prefs: { ...prefs, newsletter: v } })} />
      </section>

      <Button variant="secondary" onClick={async () => { await logout(); router.push("/"); }}>Log out</Button>
    </div>
  );
}
