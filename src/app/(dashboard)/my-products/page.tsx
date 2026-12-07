import { Suspense } from "react";
import { MyProductsPageView } from "@/components/my-products-page";

export default function MyProductsPage() {
  return (
    <Suspense>
      <MyProductsPageView />
    </Suspense>
  );
}
