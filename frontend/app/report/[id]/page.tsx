import { Suspense } from "react";
import ReportClient from "./Client";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-screen bg-paper" />}>
      <ReportClient />
    </Suspense>
  );
}
