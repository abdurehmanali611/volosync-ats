import { Suspense } from "react";
import { CandidateApplyPage } from "./CandidateApplyPage";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
          Loading…
        </div>
      }
    >
      <CandidateApplyPage />
    </Suspense>
  );
}
