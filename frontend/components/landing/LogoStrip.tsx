const rowOne = [
  "Northwind",
  "Lumen&Co",
  "BARLEY",
  "Hubcraft",
  "Atelier Noir",
  "Pixelmint",
];
const rowTwo = [
  "Orbitly",
  "Quillbase",
  "Fernwood",
  "Cobalt Labs",
  "Mosaic",
  "Nimbus",
];

function styleFor(i: number) {
  const styles = [
    "font-semibold tracking-tight",
    "font-serif italic font-normal",
    "font-bold uppercase tracking-[0.18em] text-xl",
    "font-medium tracking-tight",
  ];
  return styles[i % styles.length];
}

function Row({
  items,
  direction,
}: {
  items: string[];
  direction: "right" | "left";
}) {
  // doubled so the loop is seamless (the animation moves exactly 50%)
  const loop = [...items, ...items];
  return (
    <div className="marquee marquee-mask overflow-hidden">
      <div
        className={`marquee-track ${direction === "right" ? "marquee-right" : "marquee-left"}`}
      >
        {loop.map((name, i) => (
          <div
            key={`${name}-${i}`}
            className="mr-4 grid h-[88px] w-[230px] shrink-0 place-items-center rounded-3xl border border-lilac-border bg-lilac text-2xl text-plum-600 md:h-[104px] md:w-[280px] md:text-3xl"
          >
            <span className={styleFor(i)}>{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LogoStrip() {
  return (
    <section className="px-4 py-16 md:px-12 md:py-24">
      <div className="mx-auto max-w-[1280px] overflow-hidden rounded-[40px] bg-gradient-to-b from-white to-lilac px-0 py-16 text-center md:py-24">
        <h2 className="px-6 font-serif text-4xl tracking-tight text-night md:text-6xl">
          Trusted by teams everywhere
        </h2>
        <p className="mx-auto mt-4 max-w-md px-6 text-ink/60">
          From startups to global brands, teams use Askly to ask better
          questions.
        </p>

        <div className="mt-14 space-y-4">
          <Row items={rowOne} direction="right" />
          <Row items={rowTwo} direction="left" />
        </div>

        <p className="mt-10 text-xs text-ink/40">
          Placeholder brands for demo purposes.
        </p>
      </div>
    </section>
  );
}
