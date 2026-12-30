import { Suspense } from "react";
import { AcceptInvite } from "@/components/seller-auth-pages";

type Props = { searchParams: Promise<{ token?: string | string[] }> };

async function Content({ searchParams }: Props) {
  const { token } = await searchParams;
  return <AcceptInvite token={typeof token === "string" ? token : ""} />;
}

export default function AcceptInvitePage({ searchParams }: Props) {
  return (
    <Suspense fallback={null}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
