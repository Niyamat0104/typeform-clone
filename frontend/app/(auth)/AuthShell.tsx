import { ColorModeToggle } from "@/components/ui/ColorMode";
import Link from "next/link";
import { Logo } from "@/components/landing/Logo";
import { AuthCarousel } from "@/components/auth/AuthCarousel";

/**
 * Two-column auth page like Typeform's: a form column and a dark showcase panel.
 * `mode="login"` puts the form on the left, `mode="signup"` puts it on the right.
 */
export function AuthShell({ mode, children }: { mode: "login" | "signup"; children: React.ReactNode }) {
  const login = mode === "login";
  const brands = (
    <div>
      <p className="text-[15px] text-white/85">Trusted by over 150,000 brands.</p>
      <p className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[17px] font-medium text-white/60">
        <span>Northwind</span><span className="font-serif italic font-normal">Lumen&amp;Co</span><span className="uppercase tracking-widest">Barley</span><span>Hubcraft</span>
      </p>
    </div>
  );
  const panel = <div className="min-h-[420px] p-2 md:p-3"><AuthCarousel heading={login ? "Continue exploring powerful features that make data collection effortless" : undefined} footer={login ? undefined : brands} /></div>;
  const form = (
    <div className="flex min-h-screen flex-col px-6 py-5 md:px-8">
      <div className="flex items-center justify-between">
        {login ? <Link href="/" aria-label="Formora home" className="text-ink"><Logo /></Link> : <span />}
        <div className="flex items-center gap-2">
          {login
            ? <p className="hidden text-[14px] text-ink/60 sm:block">New to Formora? <Link href="/signup" className="font-medium text-ink underline">Sign up</Link></p>
            : <p className="flex items-center gap-3 text-[14px] text-ink/65">Already have an account? <Link href="/login" className="rounded-lg border border-line px-3.5 py-1.5 text-ink hover:bg-lilac">Log in</Link></p>}
          <ColorModeToggle />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[470px] flex-1 flex-col justify-center py-10">{children}</div>
    </div>
  );
  return (
    <div className="grid min-h-screen bg-paper md:grid-cols-2">
      {login ? <>{form}{panel}</> : <>{panel}{form}</>}
    </div>
  );
}
