"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "../AuthShell";
import { Button, Label, inputCls } from "@/components/ui/ui";
import { useStore } from "@/lib/store";

export default function Login() {
  const router = useRouter();
  const login = useStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  return (
    <AuthShell title="Welcome back" sub="Log in to your workspace."
      footer={<>New here? <Link className="font-medium text-plum-600 underline" href="/signup">Create an account</Link></>}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr("Enter a valid email address");
          if (!pw) return setErr("Enter your password");
          login(email.trim());
          router.push("/forms");
        }}
        className="space-y-4"
      >
        <div><Label>Email</Label><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><Label>Password</Label><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <Button type="submit" className="w-full">Log in</Button>
        <p className="text-[12px] text-ink/45">Demo app: any email and password works; data stays in this browser.</p>
      </form>
    </AuthShell>
  );
}
