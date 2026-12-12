import Link from "next/link";

export function FinalCTA() {
  return (
    <section className="px-6 pb-24 md:px-12">
      <div className="mx-auto max-w-[1280px] rounded-[32px] bg-night px-8 py-20 text-center text-white md:py-28">
        <h2 className="mx-auto max-w-3xl font-serif text-5xl leading-tight tracking-tight md:text-7xl">
          Start asking better questions today
        </h2>
        <Link
          href="/signup"
          className="mt-10 inline-block rounded-xl bg-white px-8 py-4 text-lg font-medium text-ink transition hover:bg-white/90"
        >
          Create your first form
        </Link>
      </div>
    </section>
  );
}
