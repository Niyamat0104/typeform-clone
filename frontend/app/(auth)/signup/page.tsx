"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthShell } from "../AuthShell";
import { Button, Label, inputCls } from "@/components/ui/ui";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { ApiError } from "@/lib/api";

export default function Signup() {
  const router = useRouter();
  const status = useBoot();
  const signup = useStore((s) => s.signup);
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
    <AuthShell title="Create your account" sub="Start building forms in minutes. No credit card needed."
      footer={<>Already have an account? <Link className="font-medium text-plum-600 underline" href="/login">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><Label>Full name</Label><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} /></div>
        <div><Label>Work email</Label><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div>
          <Label>Password</Label>
          <input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" maxLength={128} />
          <p className="mt-1 text-[12px] text-ink/50">Use 8+ characters with at least one letter and one number.</p>
        </div>
        <div><Label>Organization name</Label><input className={inputCls} value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Your company or team" maxLength={100} /></div>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
      </form>
    </AuthShell>
  );
}
