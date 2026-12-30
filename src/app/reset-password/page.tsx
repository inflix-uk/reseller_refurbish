import { Suspense } from "react";
import { ResetPassword } from "@/components/seller-auth-pages";

type Props = { searchParams: Promise<{ token?: string | string[] }> };

async function Content({ searchParams }: Props) {
  const { token } = await searchParams;
  return <ResetPassword token={typeof token === "string" ? token : ""} />;
}

export default function ResetPasswordPage({ searchParams }: Props) {
  return (
    <Suspense fallback={null}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
