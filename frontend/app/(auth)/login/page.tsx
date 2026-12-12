"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { AuthShell } from "../AuthShell";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { Label, inputCls } from "@/components/ui/ui";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { ApiError } from "@/lib/api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const router = useRouter();
  const status = useBoot();
  const login = useStore((s) => s.login);
  const [step, setStep] = useState<"email" | "password">("email");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sso, setSso] = useState(false);
  const pwRef = useRef<HTMLInputElement>(null);

  // already signed in (the session cookie is still valid)
  useEffect(() => {
    if (status === "ready") router.replace("/forms");
  }, [status, router]);
  useEffect(() => { if (step === "password") pwRef.current?.focus(); }, [step]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setErr("Enter a valid email address");
    if (step === "email") { setErr(""); return setStep("password"); }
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
    <AuthShell mode="login">
      <h1 className="text-[34px] font-normal leading-tight">Log in</h1>
      <p className="mt-2 text-[17px] text-ink/60">Build forms, gather responses, and automate your workflows.</p>
      <div className="mt-9"><SocialButtons verb="Continue" /></div>

      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <div><Label>Email</Label>
          <input className={inputCls + " py-3.5"} type="email" value={email} onChange={(e) => { setEmail(e.target.value); if (step === "password") setStep("email"); }} autoComplete="email" autoFocus />
        </div>
        {step === "password" && (
          <div className="animate-[fadeUp_.3s_ease-out]"><Label>Password</Label>
            <PasswordInput ref={pwRef} className="py-3.5" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
            <button type="button" onClick={() => setStep("email")} className="mt-2 flex items-center gap-1 text-[13px] text-ink/60 hover:text-ink"><ArrowLeft size={13} /> Use a different email</button>
          </div>
        )}
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-night py-3.5 text-[16px] font-medium text-white transition hover:opacity-90 disabled:opacity-60">
          {busy ? "Logging in…" : step === "email" ? "Continue with email" : "Log in"}
        </button>
        <p className="text-[12px] text-ink/45">After 5 wrong passwords your account is locked for 15 minutes.</p>
      </form>

      <div className="mt-6 text-center">
        <button type="button" onClick={() => setSso(true)} className="text-[15px] underline">Log in with SSO</button>
        {sso && <p role="status" className="mt-2 text-[13px] text-ink/60">Single sign-on isn&apos;t set up in this demo.</p>}
      </div>
      <p className="mt-8 border-t border-line pt-6 text-center text-[15px] text-ink/65">Don&apos;t have an account? <Link href="/signup" className="font-medium text-ink underline">Sign up</Link></p>
    </AuthShell>
  );
}
