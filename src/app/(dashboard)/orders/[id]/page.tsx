import { Suspense } from "react";
import { notFound } from "next/navigation";
import { OrderDetailView } from "@/components/order-detail";
import { getOrderDetail, ordersList } from "@/lib/mock-data";

export function generateStaticParams() {
  return ordersList.map((order) => ({ id: order.id }));
}

async function OrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = getOrderDetail(decodeURIComponent(id));

  if (!order) {
    notFound();
  }

  return <OrderDetailView order={order} />;
}

function OrderDetailFallback() {
  return (
    <div className="w-full space-y-5 px-6 py-8 lg:px-10">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-ink-hover" />
      <div className="h-10 w-72 animate-pulse rounded-lg bg-ink-hover" />
      <div className="h-28 animate-pulse rounded-xl bg-ink-hover" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-24 animate-pulse rounded-xl bg-ink-hover" />
        <div className="h-24 animate-pulse rounded-xl bg-ink-hover" />
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-ink-hover" />
    </div>
  );
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<OrderDetailFallback />}>
      <OrderDetailContent params={params} />
    </Suspense>
  );
}
