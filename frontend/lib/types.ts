export type FieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "phone"
  | "website"
  | "contact_info"
  | "address"
  | "number"
  | "date"
  | "multiple_choice"
  | "picture_choice"
  | "dropdown"
  | "yes_no"
  | "ranking"
  | "legal"
  | "rating"
  | "opinion_scale"
  | "nps"
  | "file_upload"
  | "scheduler"
  | "signature"
  | "video_audio"
  | "statement";

export interface Choice {
  id: string;
  label: string;
  image?: string;
  points?: number;
}

export type MediaLayout =
  | "stack"
  | "split-left"
  | "split-right"
  | "wallpaper"
  | "float-left"
  | "float-right";

export interface Media {
  kind: "image" | "video";
  src: string;
  layout: MediaLayout;
}

export interface Field {
  id: string;
  type: FieldType;
  title: string;
  description?: string;
  required: boolean;
  placeholder?: string;
  buttonText?: string;
  media?: Media;
  // choice-like
  choices?: Choice[];
  multiple?: boolean;
  randomize?: boolean;
  allowOther?: boolean;
  // rating / scale
  steps?: number;
  shape?: "star" | "heart" | "thumb";
  leftLabel?: string;
  centerLabel?: string;
  rightLabel?: string;
  startAtOne?: boolean;
  // text / number
  maxLength?: number;
  min?: number;
  max?: number;
  // contact info
  contactFields?: Record<string, boolean>;
  // scheduler
  scheduler?: { provider: "google" | "calendly"; url: string; durationMin: number };
  // file upload
  maxFileMb?: number;
  // video & audio answers
  recordMode?: "both" | "audio" | "video";
  maxSeconds?: number;
}

export interface Page {
  id: string;
  fields: Field[];
}

export interface Welcome {
  enabled: boolean;
  title: string;
  description?: string;
  buttonText: string;
  media?: Media;
}

export interface Ending {
  id: string;
  kind: "ending" | "redirect";
  title: string;
  description?: string;
  buttonText?: string;
  buttonLink?: string;
  redirectUrl?: string;
  media?: Media;
}

export type Op =
  | "is"
  | "is_not"
  | "contains"
  | "not_contains"
  | "begins_with"
  | "ends_with"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "answered"
  | "not_answered";

export interface Condition {
  id: string;
  /** "field:ID" | "var:NAME" | "hidden:NAME" */
  ref: string;
  op: Op;
  value: string;
}

export interface Action {
  id: string;
  type: "jump" | "add" | "subtract" | "set";
  /** jump: page id or ending id */
  target?: string;
  variable?: string;
  value?: number;
}

export interface Rule {
  id: string;
  match: "all" | "any";
  conditions: Condition[];
  actions: Action[];
}

export interface PageLogic {
  pageId: string;
  rules: Rule[];
  otherwise?: string;
}

export interface Variable {
  id: string;
  name: string;
  kind: "number" | "text";
  initial: number | string;
}

export interface Theme {
  id: string;
  name: string;
  font: string;
  background: string;
  question: string;
  answer: string;
  button: string;
  buttonText: string;
  radius: "none" | "sm" | "md" | "full";
  logo?: string;
  logoAlign: "left" | "center" | "right";
  bgImage?: string;
}

export interface FormSettings {
  removeBranding: boolean;
  closeDate?: string;
  /** closeDate as epoch ms, so the server can enforce it */
  closeAt?: number;
  closedMessage: string;
  showProgress: boolean;
  showNumbers: boolean;
  notifyEmail: string;
  languages: { code: string; name: string }[];
  translations: Record<string, Record<string, string>>;
  reportShared: boolean;
  /** add respondents to Contacts automatically (default on) */
  syncContacts?: boolean;
}

export interface ShareConfig {
  slug: string;
  embedType: "standard" | "fullpage" | "popup" | "slider" | "popover" | "sidetab";
  width: number;
  height: number;
  buttonText: string;
  hideHeaders: boolean;
  opacity: number;
}

export interface Form {
  id: string;
  workspaceId: string;
  title: string;
  status: "draft" | "published";
  createdAt: number;
  updatedAt: number;
  welcome: Welcome;
  pages: Page[];
  endings: Ending[];
  logic: PageLogic[];
  variables: Variable[];
  hiddenFields: string[];
  scoring: boolean;
  theme: Theme;
  settings: FormSettings;
  share: ShareConfig;
  views: number;
  integrations: Record<string, Record<string, string>>;
}

export type AnswerValue =
  | string
  | number
  | boolean
  | string[]
  | Record<string, string>
  | { name: string; size: number }
  | undefined;

export interface FormResponse {
  id: string;
  formId: string;
  startedAt: number;
  submittedAt?: number;
  completed: boolean;
  answers: Record<string, AnswerValue>;
  reached: string[];
  lang: string;
  hidden: Record<string, string>;
  vars: Record<string, number | string>;
  endingId?: string;
  durationMs?: number;
  device: "desktop" | "mobile";
}

export interface Workspace {
  id: string;
  name: string;
}

export interface Member {
  id: string;
  email: string;
  role: "owner" | "admin" | "member";
}

export type Plan = "free" | "basic" | "plus" | "business";

export interface Org {
  name: string;
  plan: Plan;
  members: Member[];
  brandKit: {
    name: string;
    font: string;
    background: string;
    question: string;
    answer: string;
    button: string;
    buttonText: string;
    logo?: string;
  };
  billing: { name: string; email: string; address: string; card?: string };
}

export interface User {
  id: number;
  name: string;
  email: string;
  termsAcceptedAt?: string | null;
  onboardingCompletedAt?: string | null;
  prefs: { product: boolean; tips: boolean; newsletter: boolean };
}

export interface Contact {
  id: string;
  email: string;
  name: string;
  phone?: string;
  company?: string;
  formId: string;
  createdAt: number;
  tags: string[];
}

export interface Automation {
  id: string;
  name: string;
  enabled: boolean;
  formId: string;
  conditionRef?: string;
  conditionValue?: string;
  action: "email" | "tag" | "webhook" | "slack";
  actionValue: string;
  runs: { at: number; responseId: string; note: string }[];
}

export interface ActivityEntry {
  id: string;
  at: number;
  formId: string;
  integration: string;
  note: string;
}
