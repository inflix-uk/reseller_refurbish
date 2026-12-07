import { Suspense } from "react";
import { ConversationView } from "@/components/conversation-view";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConversationView id={decodeURIComponent(id)} />;
}

export default function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="w-full space-y-5 px-6 py-8 lg:px-10">
          <div className="h-10 w-56 animate-pulse rounded-lg bg-ink-hover" />
          <div className="h-24 animate-pulse rounded-xl bg-ink-hover" />
          <div className="h-48 animate-pulse rounded-xl bg-ink-hover" />
        </div>
      }
    >
      <Content params={params} />
    </Suspense>
  );
}
