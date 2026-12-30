import { Suspense } from "react";
import { SellerIssueDetail } from "@/components/seller-issues-detail";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SellerIssueDetail id={decodeURIComponent(id)} />;
}

function Fallback() {
  return (
    <div className="w-full space-y-5 px-6 py-8 lg:px-10">
      <div className="h-10 w-56 animate-pulse rounded-lg bg-ink-hover" />
      <div className="h-24 animate-pulse rounded-xl bg-ink-hover" />
      <div className="h-72 animate-pulse rounded-xl bg-ink-hover" />
    </div>
  );
}

export default function ReportIssueDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Fallback />}>
      <Content params={params} />
    </Suspense>
  );
}
