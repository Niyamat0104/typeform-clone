import {
  CheckSquare, CreditCard, Flag, HelpCircle, Layers, MessageCircleQuestion, PanelTop, Sparkles, SplitSquareHorizontal,
  Table2, Video, Link2, type LucideIcon,
} from "lucide-react";
import type { FieldType } from "@/lib/types";
import { TYPE_BY_ID } from "@/lib/questionTypes";

/** What happens when an entry is picked. */
export type EntryAction =
  | { kind: "field"; type: FieldType; checkbox?: boolean }
  | { kind: "welcome" }
  | { kind: "ending"; redirect: boolean }
  | { kind: "soon" };

export interface Entry {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
  action: EntryAction;
}
export interface Category { title: string; entries: Entry[] }

const NEUTRAL = "#8a8590";

const field = (type: FieldType, label?: string): Entry => {
  const m = TYPE_BY_ID[type];
  return { id: type, label: label ?? m.label, icon: m.icon, color: m.color, action: { kind: "field", type } };
};
const soon = (id: string, label: string, icon: LucideIcon, color: string): Entry => ({ id, label, icon, color, action: { kind: "soon" } });

/** Three columns, like the picker layout. */
export const COLUMNS: Category[][] = [
  [
    { title: "Contact info", entries: [field("contact_info", "Contact Info"), field("email"), field("phone", "Phone Number"), field("address"), field("website")] },
    { title: "Text & Video", entries: [field("long_text", "Long Text"), field("short_text", "Short Text"), soon("video", "Video and Audio", Video, "#2e8a6b"), soon("clarify", "Clarify with AI", Sparkles, "#2e8a6b"), soon("faq", "FAQ with AI", MessageCircleQuestion, "#2e8a6b")] },
  ],
  [
    { title: "Choice", entries: [field("multiple_choice", "Multiple Choice"), field("dropdown"), field("picture_choice", "Picture Choice"), field("yes_no", "Yes/No"), field("legal"), { id: "checkbox", label: "Checkbox", icon: CheckSquare, color: "#7a4cc2", action: { kind: "field", type: "multiple_choice", checkbox: true } }] },
    { title: "Other", entries: [field("number"), field("date"), field("signature"), soon("payment", "Payment", CreditCard, "#3a79c4"), field("file_upload", "File Upload"), field("scheduler")] },
  ],
  [
    { title: "Rating & ranking", entries: [field("nps", "Net Promoter Score®"), field("opinion_scale", "Opinion Scale"), field("rating"), field("ranking"), soon("matrix", "Matrix", Table2, "#d9822b")] },
    {
      title: "Screens & structure",
      entries: [
        { id: "welcome", label: "Welcome Screen", icon: PanelTop, color: NEUTRAL, action: { kind: "welcome" } },
        soon("partial", "Partial Submit Point", Flag, NEUTRAL),
        field("statement"),
        soon("group", "Question Group", Layers, NEUTRAL),
        { id: "ending", label: "End Screen", icon: SplitSquareHorizontal, color: NEUTRAL, action: { kind: "ending", redirect: false } },
        { id: "redirect", label: "Redirect to URL", icon: Link2, color: NEUTRAL, action: { kind: "ending", redirect: true } },
      ],
    },
  ],
];

export const RECOMMENDED: Entry[] = [field("short_text", "Short Text"), field("multiple_choice", "Multiple Choice"), field("email")];

/** Apps shown in the left list; picking one jumps to the Connect tab. */
export const APPS: { id: string; label: string; color: string }[] = [
  { id: "hubspot", label: "HubSpot", color: "#ff7a59" },
  { id: "sheets", label: "Google Sheets", color: "#1e8e3e" },
];

export const SOON_ICON = HelpCircle;
