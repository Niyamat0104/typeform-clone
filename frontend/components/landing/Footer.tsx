import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-paper px-6 pb-10 pt-4 md:px-12">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 text-[16px]">
        <nav className="flex flex-wrap gap-x-7 gap-y-2 underline underline-offset-4" aria-label="Legal">
          <Link href="/signup">Cookie settings</Link>
          <Link href="/signup">Check our cookies policy to delete cookies</Link>
          <Link href="/signup">Report abuse</Link>
        </nav>
        <p className="flex items-center gap-3 text-ink/70">© Formora <Logo className="scale-75 text-night" /></p>
      </div>
    </footer>
  );
}
