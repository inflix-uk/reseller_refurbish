import { HomeInsights } from "@/components/home-insights";
import { PromoBanner } from "@/components/promo-banner";
import { SalesPanel } from "@/components/sales-panel";

export default function HomePage() {
  return (
    <div className="animate-fade-up w-full space-y-8 px-6 py-8 lg:px-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Home
        </h1>
        <p className="mt-1 text-sm text-muted">
          Here&apos;s an overview of your performance.
        </p>
      </header>

      <PromoBanner />
      <SalesPanel />
      <HomeInsights />
    </div>
  );
}
