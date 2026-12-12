import { PageLoader } from "@/components/ui/PageLoader";
import { Suspense } from "react";
import PublicFormClient from "./Client";

export default function Page() {
  return (
    <Suspense fallback={<PageLoader />}>
      <PublicFormClient />
    </Suspense>
  );
}
