/** Unguessable random string (base36) from the browser's secure random source. */
function rand(len: number): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join("");
}

export function uid(prefix = ""): string {
  const t = Date.now().toString(36).slice(-4);
  return `${prefix}${t}${rand(10)}`;
}

/** Id of a respondent's response. It is also the secret that lets that browser keep updating it. */
export function responseId(): string {
  return "r" + rand(24);
}
