import Link from "next/link";
import { Logo } from "@/components/landing/Logo";

export function AuthShell({ title, sub, children, footer }: { title: string; sub: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-[1fr_1fr]">
      <div className="flex flex-col px-6 py-8 md:px-16">
        <Link href="/" aria-label="Askly home" className="text-ink"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-[32px] font-bold leading-tight">{title}</h1>
          <p className="mt-2 text-ink/60">{sub}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-[14px] text-ink/60">{footer}</p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-aubergine md:block">
        <div className="absolute inset-0 flex flex-col justify-center px-16 text-white">
          <p className="mb-3 text-sm text-orchid">1 →</p>
          <p className="max-w-sm text-[34px] font-bold leading-tight">Forms people actually enjoy filling out.</p>
          <div className="mt-8 max-w-sm border-b border-white/50 pb-2 text-2xl text-white/60">Type your answer here…</div>
          <p className="mt-6 text-sm text-orchid/80">press Enter ↵</p>
        </div>
      </div>
    </div>
  );
}
