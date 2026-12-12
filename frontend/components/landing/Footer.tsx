import { Logo } from "./Logo";

const cols = [
  { h: "Product", l: ["Form builder", "Templates", "Results", "Integrations"] },
  { h: "Company", l: ["About", "Careers", "Contact"] },
  { h: "Resources", l: ["Help center", "Blog", "API docs"] },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-white px-6 py-16 md:px-12">
      <div className="mx-auto grid max-w-[1280px] gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-ink/60">
            Conversational forms for people who care about their data.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.h}>
            <h4 className="mb-4 font-semibold">{c.h}</h4>
            <ul className="space-y-2.5 text-ink/65">
              {c.l.map((x) => (
                <li key={x}>
                  <a href="#" className="hover:text-ink">
                    {x}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-14 max-w-[1280px] text-sm text-ink/45">
        © 2026 Askly. Built as a portfolio project.
      </p>
    </footer>
  );
}
