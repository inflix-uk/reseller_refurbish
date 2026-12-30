import { HolidayBanner } from "@/components/seller-holiday";
import { Sidebar } from "@/components/sidebar";
import { SellerSession } from "@/components/seller-session";
import { TopBar } from "@/components/top-bar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SellerSession>
      <div className="flex h-dvh overflow-hidden bg-background">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col bg-background">
          <TopBar />
          <HolidayBanner />
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      </div>
    </SellerSession>
  );
}
