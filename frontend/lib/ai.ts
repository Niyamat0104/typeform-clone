import type { Form, FieldType } from "./types";
import { applyDraft, type Draft, type DraftField } from "./formFactory";
import { makeField } from "./questionTypes";
import { uid } from "./id";

/**
 * Local, rule-based "Typeform AI" stand-in: it understands a handful of
 * common form intents and assembles a draft (questions, endings, logic).
 * There is no LLM behind it.
 */

function topicOf(prompt: string): string {
  const m =
    prompt.match(/\bfor\s+(?:my|our|a|an|the)?\s*([^.,;]+)/i) ??
    prompt.match(/\babout\s+(?:my|our|a|an|the)?\s*([^.,;]+)/i);
  const t = (m?.[1] ?? "").trim().replace(/\s+(form|survey|quiz)$/i, "");
  return t.length > 2 && t.length < 60 ? t : "";
}

const has = (p: string, ...words: string[]) => words.some((w) => p.includes(w));

export function templateDraft(prompt: string): Draft {
  const p = prompt.toLowerCase();
  const topic = topicOf(prompt);
  const t = topic || "us";
  const nameQ: DraftField = { key: "name", type: "short_text", title: "First, what's your name?", required: true };
  const emailQ: DraftField = { key: "email", type: "email", title: "Nice to meet you, {{field:NAME}}. What's your email?", required: true };

  const pipeName = (d: Draft): Draft => {
    // placeholder replaced after keys are known: handled by caller via NAME marker
    return d;
  };

  if (has(p, "quiz", "trivia", "test your")) {
    return pipeName({
      title: topic ? `${cap(topic)} quiz` : "Quick quiz",
      welcome: { title: topic ? `How well do you know ${topic}?` : "Test your knowledge", description: "5 questions. Let's go!" },
      scoring: true,
      fields: [
        { key: "q1", type: "multiple_choice", title: "Question 1: pick the correct answer", choices: ["Option A", "Option B (correct)", "Option C"], points: [0, 1, 0], required: true },
        { key: "q2", type: "multiple_choice", title: "Question 2: pick the correct answer", choices: ["Option A (correct)", "Option B", "Option C"], points: [1, 0, 0], required: true },
        { key: "q3", type: "multiple_choice", title: "Question 3: pick the correct answer", choices: ["Option A", "Option B", "Option C (correct)"], points: [0, 0, 1], required: true },
        { key: "email", type: "email", title: "Where should we send your result?" },
      ],
      endings: [
        { key: "hi", title: "You scored {{var:score}}/3: brilliant!", description: "You really know your stuff." },
        { key: "lo", title: "You scored {{var:score}}/3", description: "Give it another go: you'll do better." },
      ],
      rules: [
        { page: "q3", when: [{ field: "q3", op: "answered" }], jump: "lo" },
      ],
      notes: ["Scoring is on: each correct choice is worth 1 point and the score shows on the ending."],
    });
  }

  if (has(p, "feedback", "satisfaction", "nps", "review", "survey")) {
    return {
      title: topic ? `${cap(topic)} feedback` : "Customer feedback",
      welcome: { title: `We'd love your feedback${topic ? ` on ${topic}` : ""}`, description: "It takes less than 2 minutes." },
      fields: [
        { key: "rating", type: "rating", title: `How would you rate your experience with ${t}?`, required: true },
        { key: "nps", type: "nps", title: `How likely are you to recommend ${t} to a friend or colleague?`, required: true },
        { key: "why", type: "long_text", title: "What's the main reason for your score?" },
        { key: "fix", type: "long_text", title: "Sorry to hear that. What could we do better?" },
        { key: "email", type: "email", title: "Want us to follow up? Leave your email (optional)." },
      ],
      endings: [
        { key: "thanks", title: "Thank you for your feedback!", description: "It helps us improve." },
        { key: "sorry", title: "Thanks, and sorry we fell short", description: "We'll use your feedback to do better." },
      ],
      rules: [
        { page: "nps", when: [{ field: "nps", op: "gte", value: "9" }], jump: "email" },
        { page: "why", when: [{ field: "nps", op: "gte", value: "7" }], jump: "email" },
        { page: "email", when: [{ field: "nps", op: "lte", value: "6" }], jump: "sorry" },
      ],
      notes: ["Promoters (9–10) skip straight to the email question; detractors (0–6) get a different ending."],
    };
  }

  if (has(p, "order", "purchase", "checkout", "buy", "product")) {
    return {
      title: topic ? `${cap(topic)} order form` : "Order form",
      fields: [
        { key: "contact", type: "contact_info", title: "Who is this order for?", required: true, extra: { contactFields: { firstName: true, lastName: true, email: true, phone: true, company: false } } },
        { key: "product", type: "dropdown", title: "Which product would you like?", choices: ["Starter", "Standard", "Premium"], required: true },
        { key: "qty", type: "number", title: "How many would you like?", required: true, extra: { min: 1, max: 100 } },
        { key: "addr", type: "long_text", title: "Where should we deliver it?", required: true },
        { key: "date", type: "date", title: "When do you need it by?" },
        { key: "terms", type: "legal", title: "I agree to the terms of sale", required: true },
      ],
      endings: [{ key: "done", title: "Order received!", description: "We'll email you a confirmation shortly." }],
      notes: ["Add a payment integration from the Connect tab."],
    };
  }

  if (has(p, "event", "registration", "rsvp", "webinar", "conference", "workshop")) {
    return {
      title: topic ? `${cap(topic)} registration` : "Event registration",
      welcome: { title: `Join us${topic ? ` for ${topic}` : ""}`, description: "Reserve your spot in a minute." },
      fields: [
        { key: "contact", type: "contact_info", title: "Tell us about you", required: true, extra: { contactFields: { firstName: true, lastName: true, email: true, phone: false, company: true } } },
        { key: "attend", type: "yes_no", title: "Will you be attending?", required: true },
        { key: "guests", type: "number", title: "How many guests are you bringing?", extra: { min: 0, max: 5 } },
        { key: "diet", type: "multiple_choice", title: "Any dietary requirements?", choices: ["None", "Vegetarian", "Vegan", "Gluten-free"], extra: { multiple: true, allowOther: true } },
      ],
      endings: [
        { key: "yes", title: "You're in! See you there.", description: "A confirmation is on its way." },
        { key: "no", title: "Sorry you can't make it", description: "We'll keep you posted on future events." },
      ],
      rules: [{ page: "attend", when: [{ field: "attend", op: "is", value: "No" }], jump: "no" }],
      notes: ["Respondents who can't attend skip to a different ending."],
    };
  }

  if (has(p, "job", "application", "hiring", "recruit", "career", "candidate")) {
    return {
      title: topic ? `${cap(topic)} application` : "Job application",
      fields: [
        { key: "contact", type: "contact_info", title: "Let's start with your details", required: true, extra: { contactFields: { firstName: true, lastName: true, email: true, phone: true, company: false } } },
        { key: "site", type: "website", title: "Link to your portfolio or LinkedIn" },
        { key: "cv", type: "file_upload", title: "Upload your resume", required: true },
        { key: "why", type: "long_text", title: "Why do you want to join us?", required: true },
        { key: "start", type: "date", title: "When could you start?" },
      ],
      endings: [{ key: "done", title: "Application received", description: "We'll be in touch within a week." }],
    };
  }

  if (has(p, "contact", "enquiry", "inquiry", "support", "get in touch")) {
    return {
      title: "Contact us",
      fields: [
        nameQ,
        { key: "email", type: "email", title: "What's your email address?", required: true },
        { key: "topic", type: "dropdown", title: "What can we help with?", choices: ["Sales", "Support", "Partnerships", "Other"] },
        { key: "msg", type: "long_text", title: "How can we help?", required: true },
      ],
      endings: [{ key: "done", title: "Thanks! We'll reply within one business day." }],
    };
  }

  // default: lead generation (also the video example)
  const goal = topic || "our services";
  return {
    title: topic ? `${cap(topic)} lead form` : "Lead generation form",
    welcome: { title: `Ready to get started with ${goal}?`, description: "Answer a few quick questions and we'll tailor a plan for you.", buttonText: "Let's go" },
    fields: [
      nameQ,
      emailQ,
      { key: "phone", type: "phone", title: "What's the best number to reach you on?" },
      { key: "goal", type: "multiple_choice", title: `What's your main goal with ${goal}?`, choices: ["Get started", "Improve what I do now", "Reach a specific target", "Just exploring"], required: true },
      { key: "when", type: "multiple_choice", title: "When would you like to start?", choices: ["As soon as possible", "Within a month", "Later this year"], required: true },
      { key: "budget", type: "opinion_scale", title: "How important is price in your decision?", extra: { steps: 5, leftLabel: "Not at all", rightLabel: "Very important" } },
      { key: "call", type: "yes_no", title: "Would you like to book a free intro call?", required: true },
      { key: "book", type: "scheduler", title: "Pick a time that suits you" },
      { key: "more", type: "long_text", title: "Anything else we should know?" },
    ],
    endings: [
      { key: "booked", title: "You're booked in, {{field:NAME}}!", description: "We'll email you the details." },
      { key: "later", title: "No problem: we'll be in touch", description: "Thanks {{field:NAME}}. We'll follow up by email." },
    ],
    rules: [
      { page: "call", when: [{ field: "call", op: "is", value: "No" }], jump: "more" },
      { page: "book", when: [{ field: "book", op: "answered" }], jump: "booked" },
      { page: "more", when: [{ field: "call", op: "is", value: "No" }], jump: "later" },
    ],
    notes: ["If they decline the call, the scheduler question is skipped and they see a different ending."],
  };
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Build a Form from a prompt (tokens like {{field:NAME}} refer to the name question). */
export function generateForm(base: Form, prompt: string): { form: Form; notes: string[] } {
  const d = templateDraft(prompt);
  let form = applyDraft(base, d);
  const nameField = form.pages.flatMap((p) => p.fields).find((f) => f.type === "short_text");
  const fix = (s?: string) => (s ? s.replace(/\{\{field:NAME\}\}/g, nameField ? `{{field:${nameField.id}}}` : "") : s);
  form = {
    ...form,
    welcome: { ...form.welcome, title: fix(form.welcome.title)!, description: fix(form.welcome.description) },
    pages: form.pages.map((p) => ({ ...p, fields: p.fields.map((f) => ({ ...f, title: fix(f.title)!, description: fix(f.description) })) })),
    endings: form.endings.map((e) => ({ ...e, title: fix(e.title)!, description: fix(e.description) })),
  };
  return { form, notes: d.notes ?? [] };
}

/* ---------- conversational refinement ---------- */

function guessType(s: string): { type: FieldType; extra?: Record<string, unknown> } {
  if (has(s, "email")) return { type: "email" };
  if (has(s, "phone", "mobile", "call me")) return { type: "phone" };
  if (has(s, "website", "url", "link", "portfolio")) return { type: "website" };
  if (has(s, "date", "when", "deadline")) return { type: "date" };
  if (has(s, "file", "upload", "resume", "cv", "document")) return { type: "file_upload" };
  if (has(s, "rating", "rate", "satisf")) return { type: "rating" };
  if (has(s, "nps", "recommend")) return { type: "nps" };
  if (has(s, "yes/no", "yes or no", "yes-no", "interested", "agree")) return { type: "yes_no" };
  if (has(s, "budget", "price", "how many", "quantity", "age", "number")) return { type: "number" };
  if (has(s, "signature", "sign")) return { type: "signature" };
  if (has(s, "meeting", "schedule", "book", "appointment")) return { type: "scheduler" };
  if (has(s, "choose", "choice", "which", "select", "prefer", "options")) return { type: "multiple_choice" };
  if (has(s, "comment", "feedback", "describe", "tell us", "message", "details")) return { type: "long_text" };
  return { type: "short_text" };
}

export function refineForm(form: Form, prompt: string): { form: Form; message: string } {
  const p = prompt.toLowerCase().trim();
  const f: Form = structuredClone(form);

  if (/\b(remove|delete)\b.*\b(last|final)\b/.test(p)) {
    const last = f.pages[f.pages.length - 1];
    if (last && f.pages.length > 1) {
      f.pages.pop();
      f.logic = f.logic.filter((l) => l.pageId !== last.id);
      return { form: f, message: `Removed the last question “${last.fields[0]?.title}”.` };
    }
    return { form, message: "I can't remove the only question." };
  }
  if (/\b(shorter|fewer|shorten|simpl)/.test(p)) {
    let removed = 0;
    for (let i = f.pages.length - 1; i >= 0 && f.pages.length > 4; i--) {
      const pg = f.pages[i];
      if (pg.fields.every((x) => !x.required) && pg.fields[0].type !== "statement") {
        f.pages.splice(i, 1);
        f.logic = f.logic.filter((l) => l.pageId !== pg.id);
        removed++;
      }
    }
    return { form: f, message: removed ? `Made it shorter: removed ${removed} optional question(s).` : "It's already short, and everything left is required." };
  }
  if (/\b(all|every)\b.*\boptional\b/.test(p) || /\bmake .*optional\b/.test(p)) {
    f.pages.forEach((pg) => pg.fields.forEach((x) => (x.required = false)));
    return { form: f, message: "Made every question optional." };
  }
  if (/\b(all|every)\b.*\brequired\b/.test(p) || /\bmake .*required\b/.test(p)) {
    f.pages.forEach((pg) => pg.fields.forEach((x) => x.type !== "statement" && (x.required = true)));
    return { form: f, message: "Made every question required." };
  }
  if (/\b(add|include)\b.*\b(ending|thank)/.test(p)) {
    f.endings.push({ id: uid("e"), kind: "ending", title: "Thanks for your time!", description: "We appreciate your answers." });
    return { form: f, message: "Added another ending. Use logic to decide who sees it." };
  }
  const m = p.match(/\b(?:add|include|ask|insert)\b\s+(?:an?\s+|the\s+|one\s+)?(?:question\s+)?(?:about|for|on|asking)?\s*(.+)/);
  if (m) {
    const subject = m[1].replace(/\bquestion\b/g, "").replace(/[.!]+$/, "").trim();
    const { type } = guessType(subject);
    const title =
      type === "email" ? "What's your email address?" :
      type === "phone" ? "What's your phone number?" :
      type === "yes_no" ? `${cap(subject)}?` :
      type === "rating" ? `How would you rate ${subject.replace(/^(a |the )?rating (of|for) /, "")}?` :
      `${cap(subject)}${/\?$/.test(subject) ? "" : "?"}`;
    const field = makeField(type, title);
    f.pages.push({ id: uid("p"), fields: [field] });
    return { form: f, message: `Added a ${field.type.replace("_", " ")} question: “${title}”.` };
  }
  return {
    form,
    message: "I can add or remove questions, add endings, make everything optional/required, or shorten the form. Try “add a question about budget”.",
  };
}
