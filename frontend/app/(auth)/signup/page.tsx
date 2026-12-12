"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthShell } from "../AuthShell";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { Label, inputCls } from "@/components/ui/ui";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Logo } from "@/components/landing/Logo";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { ApiError } from "@/lib/api";

export default function Signup() {
  const router = useRouter();
  const status = useBoot();
  const signup = useStore((s) => s.signup);
  const [withEmail, setWithEmail] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [org, setOrg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "ready") router.replace("/forms");
  }, [status, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr("Tell us your name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr("Enter a valid email address");
    if (pw.length < 8) return setErr("Password must be at least 8 characters");
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return setErr("Password must include at least one letter and one number");
    setErr("");
    setBusy(true);
    try {
      await signup(name.trim(), email.trim(), pw, org.trim());
      router.push("/onboarding");
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  return (
    <AuthShell mode="signup">
      <div className="flex justify-center text-night"><Link href="/" aria-label="Formora home"><Logo /></Link></div>
      <h1 className="mt-6 text-center text-[30px] font-normal leading-tight">Sign up today. Start with a form, end with a conversation.</h1>
      <div className="mt-9"><SocialButtons verb="Sign up" /></div>
      <p className="my-5 text-center text-[14px] text-ink/60">OR</p>
      {!withEmail ? (
        <button type="button" onClick={() => setWithEmail(true)} className="w-full rounded-xl bg-night py-3.5 text-[16px] font-medium text-white transition hover:opacity-90">Sign up with email</button>
      ) : (
        <form onSubmit={submit} className="animate-[fadeUp_.3s_ease-out] space-y-4" noValidate>
          <div><Label>Full name</Label><input className={inputCls + " py-3"} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} autoFocus /></div>
          <div><Label>Work email</Label><input className={inputCls + " py-3"} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
          <div>
            <Label>Password</Label>
            <PasswordInput className="py-3" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" maxLength={128} />
            <p className="mt-1 text-[12px] text-ink/50">Use 8+ characters with at least one letter and one number.</p>
          </div>
          <div><Label>Organization name</Label><input className={inputCls + " py-3"} value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Your company or team" maxLength={100} /></div>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-night py-3.5 text-[16px] font-medium text-white transition hover:opacity-90 disabled:opacity-60">{busy ? "Creating account…" : "Create account"}</button>
        </form>
      )}
    </AuthShell>
  );
}
