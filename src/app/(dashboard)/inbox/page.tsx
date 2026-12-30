import { Suspense } from "react";
import { SellerInbox } from "@/components/seller-inbox";

function Fallback() {
  return (
    <div className="w-full space-y-5 px-6 py-8 lg:px-10">
      <div className="h-10 w-56 animate-pulse rounded-lg bg-ink-hover" />
      <div className="h-24 animate-pulse rounded-xl bg-ink-hover" />
      <div className="h-72 animate-pulse rounded-xl bg-ink-hover" />
    </div>
  );
}

export default function InboxPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <SellerInbox />
    </Suspense>
  );
}
