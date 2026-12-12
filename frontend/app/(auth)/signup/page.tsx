"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "../AuthShell";
import { Button, Label, inputCls } from "@/components/ui/ui";
import { useStore } from "@/lib/store";
import { generateForm } from "@/lib/ai";
import { newForm } from "@/lib/formFactory";

export default function Signup() {
  const router = useRouter();
  const signup = useStore((s) => s.signup);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [org, setOrg] = useState("");
  const [err, setErr] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr("Enter a valid email address");
    if (pw.length < 8) return setErr("Password must be at least 8 characters");
    if (!name.trim()) return setErr("Tell us your name");
    signup(name.trim(), email.trim(), org.trim());
    const st = useStore.getState();
    // a starter form so the workspace isn't empty
    const { form } = generateForm(newForm(st.activeWorkspaceId), "A lead generation form for my personal training services");
    st.addForm(form);
    router.push("/forms");
  };

  return (
    <AuthShell title="Create your account" sub="Start building forms in minutes. No credit card needed."
      footer={<>Already have an account? <Link className="font-medium text-plum-600 underline" href="/login">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div><Label>Full name</Label><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
        <div><Label>Work email</Label><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><Label>Password</Label><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" /></div>
        <div><Label>Organization name</Label><input className={inputCls} value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Your company or team" /></div>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <Button type="submit" className="w-full">Create account</Button>
        <p className="text-[12px] text-ink/45">Demo app: accounts live in this browser only; your password is never stored.</p>
      </form>
    </AuthShell>
  );
}
