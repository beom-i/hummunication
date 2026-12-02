"use client";

import Image from "next/image";
import { CalendarDays } from "lucide-react";
import { ProfileMenu, type WorkspaceProfile } from "./profile-menu";
import "./sidebar-motion.css";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton,
  SidebarMenuItem, SidebarRail, useSidebar,
} from "@/components/ui/sidebar";

const asset = "/images/home/";

// nav-lineup is the home 강단 라인업 card rock, cropped to the same 75% padded square as the other icons.
function NavigationIcon({ name }: { name: "home" | "lineup" | "team" }) {
  const size = name === "lineup" ? 256 : 1254;
  return (
    <span className="relative block size-4 shrink-0 overflow-hidden">
      <span className="relative block size-full overflow-hidden">
        <Image src={`${asset}nav-${name}.png`} alt="" width={size} height={size} sizes="22px"
          className="absolute -left-1/6 -top-1/6 size-[133.33%] max-w-none" />
      </span>
    </span>
  );
}

export function AppSidebar({ active = "home", onHome, onLineup, onTeam, onCalendar, profile }: {
  active?: "home" | "weekly" | "team" | "calendar";
  onHome: () => void;
  onLineup: () => void;
  onTeam: () => void;
  onCalendar: () => void;
  profile: WorkspaceProfile;
}) {
  const { state, toggleSidebar, setOpen, setOpenMobile, isMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const navigate = (action: () => void) => {
    action();
    setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" className="workspace-sidebar border-sidebar-border">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" onClick={toggleSidebar}
              aria-label={collapsed ? "사이드바 펼치기" : "사이드바 접기"}
              aria-expanded={!collapsed}
              className="sidebar-brand relative h-12 rounded-lg hover:bg-brand-mark hover:text-sidebar-foreground active:bg-brand-mark">
              <Image src={`${asset}logo-rail.png`} alt="" width={28} height={28} loading="eager" className="absolute top-1/2 left-1 -translate-y-1/2 opacity-0 transition-opacity duration-200 group-data-[collapsible=icon]:opacity-100" />
              <span className="flex min-w-[199px] flex-1 flex-col gap-0.5 whitespace-nowrap transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0">
                <span className="flex h-[15px] items-center"><Image src={`${asset}wordmark.svg`} alt="HUMMUNICATION" width={102} height={10} /></span>
                <span className="text-xs leading-[15px] tracking-[-0.96px] text-sidebar-foreground/70">27 커뮤팀</span>
              </span>
              <Image src={`${asset}chevrons-up-down.svg`} alt="" width={16} height={16} className="shrink-0 transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="gap-0 overflow-x-hidden">
        <SidebarGroup>
          <SidebarGroupLabel className="whitespace-nowrap group-data-[collapsible=icon]:mt-0">워크스페이스</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={active === "home"} onClick={() => { navigate(onHome); setOpen(true); }} tooltip="커뮤 대시보드" aria-label="커뮤 대시보드"
                className="rounded-lg font-bold">
                <NavigationIcon name="home" /><span className="shrink-0 whitespace-nowrap transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0">커뮤 대시보드</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={active === "weekly"} onClick={() => navigate(onLineup)} tooltip="강단 라인업 자동화" aria-label="강단 라인업 자동화"
                className="rounded-lg font-bold">
                <NavigationIcon name="lineup" /><span className="shrink-0 whitespace-nowrap transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0">강단 라인업 자동화</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel className="whitespace-nowrap group-data-[collapsible=icon]:mt-0">팀</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={active === "team"} onClick={() => navigate(onTeam)} tooltip="팀원" aria-label="팀원"
                className="rounded-lg font-bold">
                <NavigationIcon name="team" /><span className="shrink-0 whitespace-nowrap transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0">팀원</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton isActive={active === "calendar"} onClick={() => navigate(onCalendar)} tooltip="일정" aria-label="일정"
                className="rounded-lg font-bold">
                <CalendarDays className="size-4 shrink-0" aria-hidden="true" /><span className="shrink-0 whitespace-nowrap transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0">일정</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <ProfileMenu profile={profile} />
      </SidebarFooter>
      <SidebarRail aria-label="사이드바 접기 또는 펼치기" title="사이드바 접기 또는 펼치기" />
    </Sidebar>
  );
}
