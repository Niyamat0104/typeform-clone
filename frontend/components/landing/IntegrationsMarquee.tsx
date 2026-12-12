import Link from "next/link";
import { Reveal } from "./Reveal";

const rowOne = ["Google Sheets", "Slack", "HubSpot", "Zapier", "Webhooks", "Mailchimp", "Notion"];
const rowTwo = ["Calendly", "Stripe", "Airtable", "Salesforce", "Excel", "Intercom", "Make"];

function Row({ items, direction }: { items: string[]; direction: "right" | "left" }) {
  const loop = [...items, ...items]; // doubled so the loop is seamless (the animation moves exactly 50%)
  return (
    <div className="marquee marquee-mask overflow-hidden">
      <div className={`marquee-track ${direction === "right" ? "marquee-right" : "marquee-left"}`}>
        {loop.map((name, i) => (
          <div key={`${name}-${i}`} className="mr-4 grid h-[92px] w-[230px] shrink-0 place-items-center rounded-3xl bg-surface text-[26px] font-semibold tracking-tight text-night shadow-sm dark:text-ink md:h-[104px] md:w-[270px]">{name}</div>
        ))}
      </div>
    </div>
  );
}

/** "Connect with the tools you already use": two marquee rows and a button. */
export function IntegrationsMarquee() {
  return (
    <section className="bg-paper px-4 py-16 md:px-12 md:py-24">
      <Reveal className="mx-auto max-w-[1280px] overflow-hidden rounded-[48px] bg-gradient-to-b from-surface to-lilac py-16 text-center md:py-24">
        <h2 className="px-6 font-serif text-4xl tracking-tight md:text-6xl">Connect with the tools you already use</h2>
        <div className="mt-14 space-y-4"><Row items={rowOne} direction="right" /><Row items={rowTwo} direction="left" /></div>
        <Link href="/signup" className="mt-14 inline-block rounded-xl bg-night px-8 py-4 text-[17px] font-medium text-white transition hover:-translate-y-0.5 hover:opacity-90">Browse integrations</Link>
        <p className="mt-6 text-xs text-ink/40">Third-party names are shown only to describe what can be connected.</p>
      </Reveal>
    </section>
  );
}
