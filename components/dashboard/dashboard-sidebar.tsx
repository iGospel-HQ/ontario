"use client";

import Image from "next/image";
import icon from "@/public/icon.png";
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  CreditCard,
  ArrowRightLeft,
  Upload,
  User,
} from "lucide-react";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/use-auth-store";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

// <CHANGE> Added more navigation menu items including Withdrawals, Transactions, and Gifts
const menuItems = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    route: "/dashboard",
  },
  {
    label: "Transactions",
    icon: ArrowRightLeft,
    route: "/dashboard/transactions",
  },
  {
    label: "Wallet",
    icon: CreditCard,
    route: "/dashboard/withdrawals",
  },
  {
    label: "Publish Content",
    icon: Upload,
    route: "/dashboard/publish",
  },
  {
    label: "Profile",
    icon: User,
    route: "/dashboard/profile",
  },
  // {
  //   label: "Gifts",
  //   icon: Gift,
  //   route: "/dashboard/gifts",
  // },
  {
    label: "Logout",
    icon: LogOut,
    action: "logout",
  },
];

interface DashboardSidebarProps {
  onLogoutClick: () => void;
}

export function DashboardSidebar({ onLogoutClick }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const isAdmin = useAuthStore((s) => Boolean(s.user?.is_admin));
  // Staff accounts also get the site-wide stats page, listed first.
  const items = isAdmin
    ? [{ label: "Site Overview", icon: BarChart3, route: "/dashboard/overview" }, ...menuItems]
    : menuItems;
  const handleClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar collapsible="icon">
      {/* <CHANGE> Added SidebarHeader with IGospel logo and text */}
      <SidebarHeader>
        <Link href="/dashboard" className="flex items-center gap-2 py-1">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Image src={icon} alt="iGospel" />
          </div>
          <span className="text-lg font-semibold group-data-[collapsible=icon]:hidden">
            IGospel
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.label}>
                  {item.route ? (
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.route}
                    >
                      <Link onClick={handleClick} href={item.route}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  ) : (
                    // <CHANGE> Updated logout to call onLogoutClick prop for dialog
                    <SidebarMenuButton onClick={onLogoutClick}>
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
