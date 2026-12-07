import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ReturnDetailView } from "@/components/return-detail";
import { getReturnDetail, returns } from "@/lib/returns-data";

export function generateStaticParams() {
  return returns.map((r) => ({ id: r.id.replace("RTN-", "") }));
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = getReturnDetail(decodeURIComponent(id).replace(/^RTN-/i, ""));
  if (!detail) notFound();
  return <ReturnDetailView r={detail} />;
}

function Fallback() {
  return (
    <div className="w-full space-y-5 px-6 py-8 lg:px-10">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-ink-hover" />
      <div className="h-20 animate-pulse rounded-xl bg-ink-hover" />
      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="h-96 animate-pulse rounded-xl bg-ink-hover" />
        <div className="h-96 animate-pulse rounded-xl bg-ink-hover" />
      </div>
    </div>
  );
}

export default function ReturnDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Fallback />}>
      <Content params={params} />
    </Suspense>
  );
}
