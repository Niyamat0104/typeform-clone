const stories = [
  {
    brand: "Northwind",
    stat: "Northwind increased qualified leads by 40% with one simple form",
    who: "Placeholder customer story",
  },
  {
    brand: "Lumen&Co",
    stat: "Lumen&Co drove $3.6M in sales from a single signup flow",
    who: "Placeholder customer story",
  },
  {
    brand: "BARLEY",
    stat: "BARLEY cut survey drop-off in half after switching",
    who: "Placeholder customer story",
  },
  {
    brand: "Hubcraft",
    stat: "Hubcraft onboards new users twice as fast",
    who: "Placeholder customer story",
  },
];

export function Testimonials() {
  return (
    <section className="overflow-hidden py-20 md:py-28">
      <div className="no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto px-6 md:px-12">
        {stories.map((s) => (
          <article
            key={s.brand}
            className="flex min-h-[420px] w-[85vw] shrink-0 snap-center flex-col justify-between rounded-[28px] bg-gradient-to-br from-plum-600 via-plum-500 to-plum-400 p-8 text-white md:w-[560px] md:p-10"
          >
            <span className="text-3xl font-semibold tracking-tight">
              {s.brand}
            </span>
            <div>
              <h3 className="font-serif text-4xl leading-tight md:text-5xl">
                {s.stat}
              </h3>
              <p className="mt-6 text-sm text-white/70">{s.who}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
