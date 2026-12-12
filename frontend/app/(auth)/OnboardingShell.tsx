import Link from "next/link";
import { Logo } from "@/components/landing/Logo";
import { AuthCarousel } from "@/components/auth/AuthCarousel";

/** Onboarding frame: a centred step column next to the same dark showcase panel as login. */
export function OnboardingShell({ title, sub, children, footer }: { title: string; sub: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-paper md:grid-cols-2">
      <div className="flex flex-col px-6 py-5 md:px-8">
        <Link href="/" aria-label="Formora home" className="text-night"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-[32px] font-normal leading-tight">{title}</h1>
          <p className="mt-2 text-ink/60">{sub}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-[14px] text-ink/60">{footer}</p>
        </div>
      </div>
      <div className="hidden min-h-[420px] p-3 md:block"><AuthCarousel /></div>
    </div>
  );
}
