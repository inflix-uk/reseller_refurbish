import { Suspense } from "react";
import { notFound } from "next/navigation";
import { DisputeDetailView } from "@/components/dispute-detail";
import { disputes, getDispute } from "@/lib/disputes-data";

export function generateStaticParams() {
  return disputes.map((x) => ({ id: x.id }));
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const x = getDispute(decodeURIComponent(id));
  if (!x) notFound();
  return <DisputeDetailView x={x} />;
}

export default function DisputeCasePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="w-full space-y-5 px-6 py-8 lg:px-10">
          <div className="h-10 w-72 animate-pulse rounded-lg bg-ink-hover" />
          <div className="h-16 animate-pulse rounded-xl bg-ink-hover" />
          <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
            <div className="h-96 animate-pulse rounded-xl bg-ink-hover" />
            <div className="h-96 animate-pulse rounded-xl bg-ink-hover" />
          </div>
        </div>
      }
    >
      <Content params={params} />
    </Suspense>
  );
}
