"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthShell } from "../AuthShell";
import { Button, Label, inputCls } from "@/components/ui/ui";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { ApiError } from "@/lib/api";

export default function Login() {
  const router = useRouter();
  const status = useBoot();
  const login = useStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // already signed in (the session cookie is still valid)
  useEffect(() => {
    if (status === "ready") router.replace("/forms");
  }, [status, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr("Enter a valid email address");
    if (!pw) return setErr("Enter your password");
    setErr("");
    setBusy(true);
    try {
      await login(email.trim(), pw);
      router.push("/forms");
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" sub="Log in to your workspace."
      footer={<>New here? <Link className="font-medium text-plum-600 underline" href="/signup">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><Label>Email</Label><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><Label>Password</Label><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Logging in…" : "Log in"}</Button>
        <p className="text-[12px] text-ink/45">After 5 wrong passwords your account is locked for 15 minutes.</p>
      </form>
    </AuthShell>
  );
}
