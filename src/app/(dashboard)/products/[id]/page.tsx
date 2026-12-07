import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/product-detail";
import { getProductDetail } from "@/lib/product-detail-data";
import { products } from "@/lib/products-data";

export function generateStaticParams() {
  return products.map((p) => ({ id: p.id }));
}

async function ProductDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = getProductDetail(decodeURIComponent(id));
  if (!product) notFound();
  return <ProductDetailView p={product} />;
}

function Fallback() {
  return (
    <div className="w-full space-y-5 px-6 py-8 lg:px-10">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-ink-hover" />
      <div className="h-[420px] animate-pulse rounded-xl bg-ink-hover" />
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-40 animate-pulse rounded-xl bg-ink-hover" />
        <div className="h-40 animate-pulse rounded-xl bg-ink-hover" />
      </div>
    </div>
  );
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Fallback />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
