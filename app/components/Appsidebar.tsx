"use client";

import * as React from "react";
import {
  Home,
  Users,
  Play,
  Trophy,
  History,
  Gamepad2,
  Settings,
  MonitorSpeaker,
  BookOpen,
  Spade,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { UserButton } from "@clerk/nextjs";

const NAV_ITEMS = [
  { label: "Dashboard", path: "/dashboard", icon: Home },
  { label: "Lobby", path: "/lobby", icon: Users },
  { label: "Play vs Bot", path: "/play", icon: Gamepad2 },
  { label: "Play Locally", path: "/local", icon: MonitorSpeaker, badge: "🏠" },
  { label: "Game History", path: "/history", icon: History },
  { label: "Leaderboard", path: "/leaderboard", icon: Trophy, badge: "🔥" },
  { label: "Tips & Rules", path: "/tips", icon: BookOpen, badge: "✨" },
  { label: "Settings", path: "/settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { setOpenMobile } = useSidebar();

  const handleNav = (path: string) => {
    router.push(path);
    setOpenMobile(false);
  };

  return (
    <Sidebar className="relative w-64 bg-white dark:bg-[#0f0a1e]">
      {/* Static purple background for dark mode */}
      <div className="hidden dark:block absolute inset-0 z-0 bg-gradient-to-b from-[#130d24] via-[#0f0a1e] to-[#0a0715]" />

      {/* Header */}
      <SidebarHeader className="border-b border-gray-200 dark:border-purple-900/60 p-4 relative z-10">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600 shadow-lg shadow-purple-900/40">
            <Spade className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold leading-none tracking-tight text-black dark:text-white">
              Bridge Arena
            </span>
            <span className="text-[10px] text-gray-500 dark:text-purple-400 uppercase tracking-widest">
              Contract Bridge
            </span>
          </div>
        </Link>
      </SidebarHeader>

      {/* Navigation */}
      <SidebarContent className="relative z-10">
        <SidebarGroup>
          <SidebarGroupLabel className="text-gray-500 dark:text-purple-400">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map(({ label, path, icon: Icon, badge }) => (
                <SidebarMenuItem key={path}>
                  <SidebarMenuButton
                    onClick={() => handleNav(path)}
                    isActive={pathname === path}
                    className="cursor-pointer text-gray-700 dark:text-purple-200 hover:text-purple-600 dark:hover:text-purple-300 data-[active=true]:bg-purple-100 dark:data-[active=true]:bg-purple-900/40 data-[active=true]:text-purple-700 dark:data-[active=true]:text-purple-200 rounded-md transition-colors"
                  >
                    <Icon className="h-4 w-4" />
                    <span className="flex-1">{label}</span>
                    {badge && (
                      <Badge
                        variant="secondary"
                        className="ml-auto text-[10px] px-1.5 py-0 bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 border-0"
                      >
                        {badge}
                      </Badge>
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="border-t border-gray-200 dark:border-purple-900/60 p-4 relative z-10">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700 dark:text-purple-200">
            My Account
          </span>
          <UserButton />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
