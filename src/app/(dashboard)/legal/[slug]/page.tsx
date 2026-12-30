import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PolicyView } from "@/components/legal-pages";
import { getPolicy, policies } from "@/lib/legal-data";

export function generateStaticParams() {
  // seller-terms has its own live page (legal/seller-terms).
  return policies.filter((p) => p.slug !== "seller-terms").map((p) => ({ slug: p.slug }));
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getPolicy(slug);
  if (!p) notFound();
  return <PolicyView p={p} />;
}

export default function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="w-full px-6 py-8 lg:px-10"><div className="h-96 animate-pulse rounded-2xl bg-ink-hover" /></div>}>
      <Content params={params} />
    </Suspense>
  );
}
