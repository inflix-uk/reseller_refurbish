import { Suspense } from "react";
import { ReportIssuesView } from "@/components/report-issues-page";

export default function ReportIssuesPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full space-y-5 px-6 py-8 lg:px-10">
          <div className="h-10 w-56 animate-pulse rounded-lg bg-ink-hover" />
          <div className="h-20 animate-pulse rounded-xl bg-ink-hover" />
          <div className="h-72 animate-pulse rounded-xl bg-ink-hover" />
        </div>
      }
    >
      <ReportIssuesView />
    </Suspense>
  );
}
