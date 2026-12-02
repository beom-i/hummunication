"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { AppSidebar } from "./app-sidebar";
import { useWorkspaceStartup } from "./workspace-startup";
import { WorkIntro } from "./work-intro";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { SessionGuard } from "@/features/auth/components/session-guard";
import type { WorkspaceProfile } from "./profile-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const StartWeeklyContext = createContext<(() => void) | null>(null);

export function useStartWeekly() {
  const startWeekly = useContext(StartWeeklyContext);
  if (!startWeekly) throw new Error("WorkspaceShell is required");
  return startWeekly;
}

// Pages with unsaved edits mark themselves; in-app exits (sidebar, 이전 on the first step) go through leave().
type LeaveGuard = { setUnsaved: (unsaved: boolean) => void; leave: (go: () => void) => void };
const LeaveGuardContext = createContext<LeaveGuard | null>(null);

export function useLeaveGuard() {
  const guard = useContext(LeaveGuardContext);
  if (!guard) throw new Error("WorkspaceShell is required");
  return guard;
}

function WorkspaceContent({ children, profile }: { children: React.ReactNode; profile: WorkspaceProfile }) {
  const pathname = usePathname();
  const router = useRouter();
  const { setOpen } = useSidebar();
  const weekly = pathname === "/weekly" || pathname === "/bulletins";
  const { entering } = useWorkspaceStartup();
  let active: "home" | "weekly" | "team" | "calendar" = "home";
  if (weekly) active = "weekly";
  else if (pathname === "/team") active = "team";
  else if (pathname === "/calendar") active = "calendar";
  const [weeklyIntroStartedAt, setWeeklyIntroStartedAt] = useState<number | null>(null);
  const finishWeeklyIntro = useCallback(() => setWeeklyIntroStartedAt(null), []);
  const startWeekly = useCallback(() => {
    if (weeklyIntroStartedAt !== null) return;
    flushSync(() => setWeeklyIntroStartedAt(performance.now()));
    // Paint the overlay before collapsing the sidebar or starting navigation.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      setOpen(false);
      router.push("/weekly?step=1");
    }));
  }, [router, setOpen, weeklyIntroStartedAt]);
  const unsaved = useRef(false);
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const leaveGuard = useMemo<LeaveGuard>(() => ({
    setUnsaved: value => { unsaved.current = value; },
    leave: go => { if (unsaved.current) setPendingLeave(() => go); else go(); },
  }), []);

  return <StartWeeklyContext.Provider value={startWeekly}><LeaveGuardContext.Provider value={leaveGuard}>
    <div className="home-scene flex min-h-svh w-full" data-view={weekly ? "weekly" : "home"} data-entering={entering}>
      <div className="contents" inert={entering || weeklyIntroStartedAt !== null}>
        <AppSidebar profile={profile} active={active} onHome={() => leaveGuard.leave(() => router.push("/home"))} onLineup={() => { if (!weekly) startWeekly(); }} onTeam={() => leaveGuard.leave(() => router.push("/team"))} onCalendar={() => leaveGuard.leave(() => router.push("/calendar"))} />
        <SidebarTrigger aria-label="메뉴 열기" className="fixed top-4 left-4 z-20 bg-background md:hidden" />
        {children}
      </div>
      {weeklyIntroStartedAt !== null && <div className="home-theme fixed inset-0 z-50" data-weekly-intro><WorkIntro startedAt={weeklyIntroStartedAt} onComplete={finishWeeklyIntro} /></div>}
      <Dialog open={!!pendingLeave} onOpenChange={open => { if (!open) setPendingLeave(null); }}>
        <DialogContent className="weekly-popover rounded-2xl">
          <DialogHeader><DialogTitle>저장하지 않은 내용이 있어요</DialogTitle><DialogDescription>지금 나가면 저장하지 않은 내용이 사라져요.</DialogDescription></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setPendingLeave(null)}>계속 작성</Button><Button variant="destructive" onClick={() => { const go = pendingLeave; setPendingLeave(null); go?.(); }}>나가기</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  </LeaveGuardContext.Provider></StartWeeklyContext.Provider>;
}

export function WorkspaceShell({ children, profile }: { children: React.ReactNode; profile: WorkspaceProfile }) {
  const { onReady } = useWorkspaceStartup();
  useEffect(onReady, [onReady]);
  const pathname = usePathname();
  const weekly = pathname === "/weekly" || pathname === "/bulletins";
  return <TooltipProvider delayDuration={150}>
    <SidebarProvider defaultOpen={!weekly} style={{ "--sidebar-width-icon": "64px" } as React.CSSProperties}>
      <SessionGuard />
      <WorkspaceContent profile={profile}>{children}</WorkspaceContent>
    </SidebarProvider>
  </TooltipProvider>;
}
