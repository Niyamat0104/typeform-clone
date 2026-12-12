import {
  AlignLeft, Calendar, CalendarClock, ChevronDownCircle, Gauge, Globe, Hash,
  Image as ImageIcon, ListOrdered, ListChecks, Mail, MessageSquare, Phone,
  MapPin, PenLine, Video, Scale, SlidersHorizontal, Star, ThumbsUp, Type, Upload, UserRound,
  type LucideIcon,
} from "lucide-react";
import type { Choice, Field, FieldType } from "./types";
import { uid } from "./id";

export interface TypeMeta {
  type: FieldType;
  label: string;
  group: string;
  color: string;
  icon: LucideIcon;
  blurb: string;
}

export const TYPES: TypeMeta[] = [
  { type: "contact_info", label: "Contact info", group: "Contact info", color: "#c9588f", icon: UserRound, blurb: "Name, email, phone and company in one go" },
  { type: "address", label: "Address", group: "Contact info", color: "#c9588f", icon: MapPin, blurb: "Street, city, state, postcode and country" },
  { type: "email", label: "Email", group: "Contact info", color: "#c9588f", icon: Mail, blurb: "Validated email address" },
  { type: "phone", label: "Phone number", group: "Contact info", color: "#c9588f", icon: Phone, blurb: "Phone number input" },
  { type: "website", label: "Website", group: "Contact info", color: "#c9588f", icon: Globe, blurb: "Validated URL" },
  { type: "multiple_choice", label: "Multiple choice", group: "Choice", color: "#7a4cc2", icon: ListChecks, blurb: "Pick one or several options" },
  { type: "picture_choice", label: "Picture choice", group: "Choice", color: "#7a4cc2", icon: ImageIcon, blurb: "Options with images" },
  { type: "dropdown", label: "Dropdown", group: "Choice", color: "#7a4cc2", icon: ChevronDownCircle, blurb: "Long lists in a select" },
  { type: "yes_no", label: "Yes/No", group: "Choice", color: "#7a4cc2", icon: ThumbsUp, blurb: "A simple binary answer" },
  { type: "ranking", label: "Ranking", group: "Choice", color: "#7a4cc2", icon: ListOrdered, blurb: "Put options in order" },
  { type: "legal", label: "Legal", group: "Choice", color: "#7a4cc2", icon: Scale, blurb: "Accept terms and conditions" },
  { type: "video_audio", label: "Video and Audio", group: "Text & Video", color: "#2e8a6b", icon: Video, blurb: "Respondents record a video or audio answer" },
  { type: "short_text", label: "Short text", group: "Text", color: "#2e8a6b", icon: Type, blurb: "A single line of text" },
  { type: "long_text", label: "Long text", group: "Text", color: "#2e8a6b", icon: AlignLeft, blurb: "Paragraph answers" },
  { type: "rating", label: "Rating", group: "Rating & scales", color: "#d9822b", icon: Star, blurb: "Stars, hearts or thumbs" },
  { type: "opinion_scale", label: "Opinion scale", group: "Rating & scales", color: "#d9822b", icon: SlidersHorizontal, blurb: "A numeric scale with labels" },
  { type: "nps", label: "Net Promoter Score®", group: "Rating & scales", color: "#d9822b", icon: Gauge, blurb: "0–10 likelihood to recommend" },
  { type: "number", label: "Number", group: "Other", color: "#3a79c4", icon: Hash, blurb: "Numeric answer with min/max" },
  { type: "date", label: "Date", group: "Other", color: "#3a79c4", icon: Calendar, blurb: "Pick a date" },
  { type: "file_upload", label: "File upload", group: "Other", color: "#3a79c4", icon: Upload, blurb: "Collect files from respondents" },
  { type: "scheduler", label: "Scheduler", group: "Other", color: "#3a79c4", icon: CalendarClock, blurb: "Book meetings via Google Calendar or Calendly" },
  { type: "signature", label: "Signature", group: "Other", color: "#3a79c4", icon: PenLine, blurb: "Sign right in the form" },
  { type: "statement", label: "Statement", group: "Other", color: "#8a8590", icon: MessageSquare, blurb: "Show a message, no answer needed" },
];

export const TYPE_BY_ID: Record<FieldType, TypeMeta> = Object.fromEntries(
  TYPES.map((t) => [t.type, t]),
) as Record<FieldType, TypeMeta>;

export const CHOICE_TYPES: FieldType[] = [
  "multiple_choice",
  "picture_choice",
  "dropdown",
  "yes_no",
  "ranking",
];

export const mkChoice = (label: string): Choice => ({ id: uid("c"), label });

export function makeField(type: FieldType, title?: string): Field {
  const meta = TYPE_BY_ID[type];
  const f: Field = {
    id: uid("f"),
    type,
    title: title ?? defaultTitle(type),
    required: type !== "statement",
  };
  switch (type) {
    case "multiple_choice":
      f.choices = [mkChoice("Choice 1"), mkChoice("Choice 2"), mkChoice("Choice 3")];
      break;
    case "picture_choice":
      f.choices = [mkChoice("Choice 1"), mkChoice("Choice 2"), mkChoice("Choice 3")];
      break;
    case "dropdown":
      f.choices = [mkChoice("Option 1"), mkChoice("Option 2"), mkChoice("Option 3")];
      break;
    case "ranking":
      f.choices = [mkChoice("First"), mkChoice("Second"), mkChoice("Third")];
      break;
    case "yes_no":
      f.choices = [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
      ];
      break;
    case "rating":
      f.steps = 5;
      f.shape = "star";
      break;
    case "opinion_scale":
      f.steps = 10;
      f.startAtOne = true;
      f.leftLabel = "Not likely";
      f.rightLabel = "Very likely";
      break;
    case "nps":
      f.leftLabel = "Not at all likely";
      f.rightLabel = "Extremely likely";
      break;
    case "contact_info":
      f.contactFields = { firstName: true, lastName: true, email: true, phone: false, company: false };
      break;
    case "scheduler":
      f.scheduler = { provider: "google", url: "", durationMin: 30 };
      break;
    case "legal":
      f.required = true;
      break;
    case "file_upload":
      f.maxFileMb = 5;
      break;
    case "video_audio":
      f.recordMode = "both";
      f.maxSeconds = 30;
      break;
    case "statement":
      f.buttonText = "Continue";
      break;
    default:
      break;
  }
  void meta;
  return f;
}

function defaultTitle(t: FieldType): string {
  switch (t) {
    case "email": return "What's your email address?";
    case "phone": return "What's your phone number?";
    case "website": return "What's your website?";
    case "contact_info": return "Contact details";
    case "address": return "What's your address?";
    case "short_text": return "Your question here. Recall information with @";
    case "long_text": return "Tell us more";
    case "yes_no": return "Are you interested?";
    case "rating": return "How would you rate your experience?";
    case "opinion_scale": return "How likely are you to try this?";
    case "nps": return "How likely are you to recommend us to a friend or colleague?";
    case "date": return "When would you like to start?";
    case "number": return "Enter a number";
    case "file_upload": return "Upload a file";
    case "video_audio": return "Record your answer";
    case "scheduler": return "Book a time that works for you";
    case "signature": return "Please sign below";
    case "legal": return "I accept the terms and conditions";
    case "statement": return "Here's something you should know";
    case "ranking": return "Rank these in order of importance";
    case "dropdown": return "Select an option";
    case "picture_choice": return "Pick a picture";
    default: return "Your question here";
  }
}

export const FONTS: { label: string; value: string }[] = [
  { label: "DM Sans", value: "var(--font-dm-sans), system-ui, sans-serif" },
  { label: "Instrument Serif", value: "var(--font-instrument), Georgia, serif" },
  { label: "Helvetica", value: "Helvetica, Arial, sans-serif" },
  { label: "Georgia", value: "Georgia, 'Times New Roman', serif" },
  { label: "Trebuchet", value: "'Trebuchet MS', Verdana, sans-serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Courier", value: "'Courier New', monospace" },
  { label: "System UI", value: "system-ui, -apple-system, sans-serif" },
];
