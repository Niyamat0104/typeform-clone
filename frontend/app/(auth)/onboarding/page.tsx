"use client";

import { PageLoader } from "@/components/ui/PageLoader";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Briefcase, GraduationCap, User as UserIcon } from "lucide-react";
import { OnboardingShell as AuthShell } from "../OnboardingShell";
import { Button, Toggle, cn } from "@/components/ui/ui";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { ApiError } from "@/lib/api";
import { generateForm } from "@/lib/ai";
import { newForm } from "@/lib/formFactory";

const PURPOSES = [
  { id: "personal", label: "Personal", icon: UserIcon },
  { id: "school", label: "School", icon: GraduationCap },
  { id: "work", label: "Work", icon: Briefcase },
] as const;

const GOALS = [
  { id: "events", label: "Plan or RSVP to events", starter: "An event registration form for my upcoming event" },
  { id: "recruit", label: "Recruit and hire", starter: "A job application form for my open role" },
  { id: "feedback", label: "Collect feedback", starter: "A customer feedback survey for my product" },
  { id: "engage", label: "Engage my audience", starter: "A newsletter signup form for my audience" },
  { id: "sales", label: "Generate leads", starter: "A lead generation form for my business" },
  { id: "research", label: "Run research", starter: "A market research survey about my idea" },
] as const;

export default function Onboarding() {
  const router = useRouter();
  const status = useBoot();
  const user = useStore((s) => s.user);
  const acceptConsent = useStore((s) => s.acceptConsent);
  const completeOnboarding = useStore((s) => s.completeOnboarding);

  const [picked, setStep] = useState<"consent" | "purpose" | "goal">("consent");
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [personalization, setPersonalization] = useState(false);
  const [enrichment, setEnrichment] = useState(false);
  const [purpose, setPurpose] = useState<string>("");
  const [goal, setGoal] = useState<string>("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "anon") router.replace("/login");
  }, [status, router]);
  useEffect(() => {
    if (user?.onboardingCompletedAt) router.replace("/forms");
  }, [user, router]);
  // resume where the account left off (terms already accepted, e.g. after closing the tab)
  const step = picked === "consent" && user?.termsAcceptedAt ? "purpose" : picked;

  if (!user) return <PageLoader />;

  const run = async (fn: () => Promise<void>) => {
    setErr("");
    setBusy(true);
    try { await fn(); } catch (e) { setErr(e instanceof ApiError ? e.message : "Something went wrong. Please try again."); }
    setBusy(false);
  };

  const finish = () => run(async () => {
    await completeOnboarding(purpose, goal);
    // a starter form matching the goal, so the workspace isn't empty
    const st = useStore.getState();
    if (!st.forms.length) {
      const g = GOALS.find((x) => x.id === goal);
      const { form } = generateForm(newForm(st.activeWorkspaceId), g?.starter ?? "A lead generation form for my business");
      st.addForm(form);
    }
    router.push("/forms");
  });

  return (
    <AuthShell
      title={step === "consent" ? `Welcome, ${user.name.split(" ")[0]}` : step === "purpose" ? "What will you use Formora for?" : "What do you want to do first?"}
      sub={step === "consent" ? "A quick check on terms and privacy before we begin." : "This helps us set up your workspace."}
      footer={<span>Step {step === "consent" ? 1 : step === "purpose" ? 2 : 3} of 3</span>}
    >
      {step === "consent" && (
        <div className="space-y-5">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-plum-600" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            <span className="text-[14px]">I agree to the Terms of Service and Privacy Policy. <span className="text-ink/50">(required)</span></span>
          </label>
          <div className="space-y-4 rounded-xl border border-line p-4">
            <Toggle label="Product news and tips by email" hint="Optional. You can change this any time in Account settings." checked={marketing} onChange={setMarketing} />
            <Toggle label="Personalized recommendations" hint="Optional. Use my activity to suggest templates." checked={personalization} onChange={setPersonalization} />
            <Toggle label="Data enrichment" hint="Optional. Add public company info to my contacts." checked={enrichment} onChange={setEnrichment} />
          </div>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <Button className="w-full" disabled={!terms || busy} onClick={() => run(async () => { await acceptConsent({ marketing_emails: marketing, personalization, data_enrichment: enrichment }); setStep("purpose"); })}>
            {busy ? "Saving…" : "Continue"}
          </Button>
        </div>
      )}

      {step === "purpose" && (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            {PURPOSES.map((p) => (
              <button key={p.id} onClick={() => setPurpose(p.id)} aria-pressed={purpose === p.id}
                className={cn("flex flex-col items-center gap-2 rounded-xl border px-3 py-5 text-[14px] transition", purpose === p.id ? "border-plum-600 bg-lilac font-medium text-plum-600" : "border-line hover:bg-lilac/50")}>
                <p.icon size={22} /> {p.label}
              </button>
            ))}
          </div>
          <Button className="w-full" disabled={!purpose} onClick={() => setStep("goal")}>Continue</Button>
        </div>
      )}

      {step === "goal" && (
        <div className="space-y-5">
          <div className="grid gap-2">
            {GOALS.map((g) => (
              <button key={g.id} onClick={() => setGoal(g.id)} aria-pressed={goal === g.id}
                className={cn("rounded-xl border px-4 py-3 text-left text-[14px] transition", goal === g.id ? "border-plum-600 bg-lilac font-medium text-plum-600" : "border-line hover:bg-lilac/50")}>
                {g.label}
              </button>
            ))}
          </div>
          {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setStep("purpose")} disabled={busy}>Back</Button>
            <Button className="flex-1" disabled={!goal || busy} onClick={finish}>{busy ? "Setting up…" : "Go to my workspace"}</Button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
