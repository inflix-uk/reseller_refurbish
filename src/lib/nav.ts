import {
  BadgePoundSterling,
  BarChart3,
  Boxes,
  Gavel,
  Gift,
  Home,
  Inbox,
  LayoutList,
  Megaphone,
  Package,
  Scale,
  Search,
  ShoppingBag,
  TriangleAlert,
  Undo2,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const mainNav: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Orders", href: "/orders", icon: ShoppingBag },
  { label: "Listings", href: "/listings", icon: LayoutList },
  { label: "AdBoost", href: "/adboost", icon: Megaphone },
  { label: "My products", href: "/my-products", icon: Package },
  { label: "Products", href: "/products", icon: Boxes },
  { label: "Returns", href: "/returns", icon: Undo2 },
  { label: "Inbox", href: "/inbox", icon: Inbox },
  { label: "Payouts", href: "/payouts", icon: BadgePoundSterling },
  { label: "Performance", href: "/performance", icon: BarChart3 },
  { label: "Sourcing insights", href: "/sourcing-insights", icon: Search },
  { label: "Disputes", href: "/disputes", icon: Gavel },
  { label: "Report issues", href: "/report-issues", icon: TriangleAlert },
  { label: "Legal", href: "/legal", icon: Scale },
];

export const growNav: NavItem[] = [
  { label: "Partnerships", href: "/partnerships", icon: Gift },
  { label: "Refer a seller", href: "/refer", icon: UserPlus },
];

export const sellerProfile = {
  name: "Muhammad Ali",
  role: "Seller",
  initials: "MA",
  email: "ali@zextons.co.uk",
  company: "ZEXTONS LIMITED",
};
