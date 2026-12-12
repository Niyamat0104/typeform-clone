import type { Theme } from "./types";

export const PRESET_THEMES: Theme[] = [
  { id: "t-aubergine", name: "Aubergine", font: "var(--font-dm-sans), system-ui, sans-serif", background: "#3b1f4d", question: "#ffffff", answer: "#e4bdf7", button: "#e4bdf7", buttonText: "#3b1f4d", radius: "md", logoAlign: "left" },
  { id: "t-paper", name: "Paper", font: "var(--font-dm-sans), system-ui, sans-serif", background: "#faf9fb", question: "#262627", answer: "#6d3a8c", button: "#262627", buttonText: "#ffffff", radius: "md", logoAlign: "left" },
  { id: "t-lime", name: "Lime", font: "var(--font-dm-sans), system-ui, sans-serif", background: "#d9f56b", question: "#262026", answer: "#262026", button: "#262026", buttonText: "#d9f56b", radius: "full", logoAlign: "left" },
  { id: "t-ocean", name: "Ocean", font: "Helvetica, Arial, sans-serif", background: "#0f3d5c", question: "#ffffff", answer: "#7fd1ff", button: "#7fd1ff", buttonText: "#0f3d5c", radius: "sm", logoAlign: "left" },
  { id: "t-sunset", name: "Sunset", font: "Georgia, 'Times New Roman', serif", background: "#fff1e6", question: "#5b2a14", answer: "#d9582b", button: "#d9582b", buttonText: "#ffffff", radius: "full", logoAlign: "center" },
  { id: "t-mono", name: "Mono", font: "'Courier New', monospace", background: "#111111", question: "#f5f5f5", answer: "#9be58b", button: "#9be58b", buttonText: "#111111", radius: "none", logoAlign: "left" },
];

export const DEFAULT_THEME: Theme = PRESET_THEMES[0];

export const RADIUS_PX: Record<Theme["radius"], string> = {
  none: "0px",
  sm: "4px",
  md: "10px",
  full: "999px",
};

/** Generated "gallery" images (inline SVG, no network needed). */
function svg(a: string, b: string, shape: string): string {
  const s = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 600'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='800' height='600' fill='url(#g)'/>${shape}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
}
export const GALLERY: { id: string; name: string; src: string }[] = [
  { id: "g1", name: "Dusk", src: svg("#6d3a8c", "#e4bdf7", "<circle cx='600' cy='170' r='90' fill='#fff' opacity='.35'/>") },
  { id: "g2", name: "Meadow", src: svg("#2e8a6b", "#d9f56b", "<path d='M0 460 Q200 360 400 450 T800 420 V600 H0Z' fill='#fff' opacity='.25'/>") },
  { id: "g3", name: "Ocean", src: svg("#0f3d5c", "#7fd1ff", "<path d='M0 400 Q100 350 200 400 T400 400 T600 400 T800 400 V600 H0Z' fill='#fff' opacity='.2'/>") },
  { id: "g4", name: "Peach", src: svg("#ff9a76", "#ffe0c2", "<circle cx='200' cy='400' r='140' fill='#fff' opacity='.3'/>") },
  { id: "g5", name: "Slate", src: svg("#262026", "#5a4c5c", "<rect x='120' y='120' width='260' height='260' rx='30' fill='#fff' opacity='.12'/>") },
  { id: "g6", name: "Rose", src: svg("#c9588f", "#ffd1e6", "<circle cx='420' cy='300' r='200' fill='#fff' opacity='.2'/><circle cx='520' cy='260' r='100' fill='#fff' opacity='.2'/>") },
];
