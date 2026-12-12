import { Suspense } from "react";
import PublicFormClient from "./Client";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-screen bg-paper" />}>
      <PublicFormClient />
    </Suspense>
  );
}
