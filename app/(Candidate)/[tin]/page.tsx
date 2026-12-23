import { Suspense } from "react";
import { CandidateTenantJobsPage } from "./CandidateTenantJobsPage";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
          Loading careers…
        </div>
      }
    >
      <CandidateTenantJobsPage />
    </Suspense>
  );
}
