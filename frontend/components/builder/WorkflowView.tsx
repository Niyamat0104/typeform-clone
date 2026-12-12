"use client";

import { useState } from "react";
import { useForm } from "@/lib/useForm";
import { WorkflowTab } from "./WorkflowTab";
import { LogicEditor } from "./LogicEditor";

/** The Workflow tab page: variables, scoring, hidden fields and the logic editor. */
export function WorkflowView({ id }: { id: string }) {
  const { form, update } = useForm(id);
  const [logicPage, setLogicPage] = useState<string | null>(null);
  if (!form) return null;
  return (
    <div className="h-full min-h-0 overflow-y-auto bg-paper">
      <WorkflowTab form={form} update={update} openLogic={setLogicPage} />
      <LogicEditor form={form} pageId={logicPage} onClose={() => setLogicPage(null)} update={update} />
    </div>
  );
}
