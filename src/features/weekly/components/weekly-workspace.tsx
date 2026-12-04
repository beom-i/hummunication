"use client";

import { CardPagesProvider } from "@/features/weekly/templates/card-pages";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { loadWeekly, saveWeekly } from "@/features/weekly/actions";
import { prepareWeeklyPhotos, weeklyValuesForSave } from "@/features/weekly/client";
import { setFormErrors } from "@/lib/form-errors";
import { invalidInput, type AppError } from "@/lib/result";
import type { WeeklyRecord } from "@/features/weekly/schemas";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FormProvider, useForm, useWatch, type FieldErrors, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { reportServerError } from "@/features/auth/utils/report-server-error";
import { WorkIntro } from "@/features/workspace/components/work-intro";
import { useLeaveGuard } from "@/features/workspace/components/workspace-shell";
import { useSidebar } from "@/components/ui/sidebar";
import { bulletinHref } from "@/features/bulletins/utils/format";
import { sermonDateFor } from "@/features/weekly/utils/publish-dates";
import { allowBulletinEdit, canEditBulletin, endBulletinEdit } from "@/features/bulletins/utils/edit-session";
import { FieldError } from "@/components/ui/field";
import { WeeklyHeading, WeeklyFooter } from "./weekly-layout";
import { WeeklyStepSkeleton, WeeklyLoadingScreen } from "./weekly-skeleton";
import { ProgressSidebar } from "./progress-sidebar";
import { useWeeklyTransition } from "../hooks/use-weekly-transition";
import { weeklyHeading, weeklyLocation, weeklyIndicatorStep, boundedEntryIndex } from "../utils/workflow";
import { sidebarOffset } from "@/features/workspace/utils/sidebar-offset";
import { initialWeeklyValues } from "../utils/initial-values";
import { firstWeeklyError } from "../utils/form-feedback";
import { WeeklyStepContent } from "./weekly-step-content";
import "./weekly-workspace.css";
import { weeklyDefaultValues, weeklyDraftSchema, weeklySchema, type WeeklyFormData } from "../schemas";
import { SermonPagesProvider } from "@/features/weekly/templates/sermon-pages";

export function WeeklyWorkspace() {
  const search = useSearchParams();
  const router = useRouter();
  const { state, isMobile } = useSidebar();
  const main = useRef<HTMLElement>(null);
  const [progressOpen, setProgressOpen] = useState(true);
  const [pending, startTransition] = useTransition();
  // Pre-save history entries have no bulletin param; after the first save they still mean this bulletin.
  const [savedId, setSavedId] = useState<string | null>(null);
  const editingId = search.get("bulletin") ?? savedId;
  const [readyFor, setReadyFor] = useState<string | null | undefined>(undefined);
  const stored = useRef<WeeklyRecord | null>(null);
  const { step, view } = weeklyLocation(search);
  const { navigate, loading, loadingTarget } = useWeeklyTransition(main, editingId, pending);
  const methods = useForm<WeeklyFormData>({ resolver: zodResolver(weeklySchema), defaultValues: { ...weeklyDefaultValues, date: "", sermon: { ...weeklyDefaultValues.sermon, date: "" } }, mode: "onTouched" });
  const { reset, setError, clearErrors, getValues, trigger, formState: { errors, isDirty } } = methods;
  const { setUnsaved, leave } = useLeaveGuard();
  // Saving and loading both reset() the form, so isDirty means edits since the last save.
  useEffect(() => {
    setUnsaved(isDirty);
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); setUnsaved(false); };
  }, [isDirty, setUnsaved]);
  const sections = useWatch({ control: methods.control, name: "sections" });
  const families = useWatch({ control: methods.control, name: "families" });
  const senders = useWatch({ control: methods.control, name: "senders" }) ?? [];
  useEffect(() => {
    // Already showing this bulletin (just saved or returned via history): keep unsaved edits instead of reloading.
    if (editingId && stored.current?.id === editingId) { setReadyFor(editingId); return; }
    let cancelled = false;
    const load = async () => {
      try {
        stored.current = null;
        if (editingId) {
          if (!canEditBulletin(editingId)) { router.replace(bulletinHref(editingId)); return; }
          const result = await loadWeekly(editingId);
          if (cancelled) return;
          if (result.ok) {
            stored.current = result.data;
            reset(result.data.data);
          } else {
            setError("root", { type: "load", message: result.error.message });
            reportServerError(result.error);
          }
        } else reset(initialWeeklyValues());
        setReadyFor(editingId);
      } catch {
        if (!cancelled) {
          const message = "주보를 불러오지 못했어요. 연결을 확인해 주세요";
          setError("root", { type: "load", message }); toast.error(message); setReadyFor(editingId);
        }
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [editingId, reset, setError, router]);

  const showSaveError = (error: AppError) => {
    setFormErrors(methods, error);
    const fields = Object.fromEntries(Object.entries(error.fields ?? {}).map(([path, [message]]) => [path.replace(/^values\./, ""), { message }]));
    const date = getValues("date");
    toast.error(`저장하지 못했어요 · ${firstWeeklyError(fields as FieldErrors<WeeklyFormData>) ?? error.message}`, error.code === "CONFLICT" ? { action: { label: "저장된 주보 열기", onClick: () => window.open(bulletinHref(date), "_blank", "noreferrer") } } : undefined);
    if (error.code === "UNAUTHORIZED") reportServerError(error);
  };
  const finishIntro = useCallback(() => window.history.replaceState(null, "", "/weekly?step=1"), []);
  const save = (close = false) => startTransition(async () => {
    clearErrors();
    const parsed = weeklyDraftSchema.safeParse(getValues());
    if (!parsed.success) {
      const error = invalidInput(parsed.error);
      if (!error.ok) { showSaveError(error.error); }
      return;
    }
    try {
      const photos = await prepareWeeklyPhotos(parsed.data);
      if (!photos.ok) { showSaveError(photos.error); return; }
      photos.data.families.forEach((group, index) => methods.setValue(`families.${index}.photo_id`, group.photo_id));
      methods.setValue("sermon.thumbnailId", photos.data.sermon.thumbnailId);
      const result = await saveWeekly({ ref: stored.current?.ref ?? null, values: weeklyValuesForSave(photos.data) });
      if (!result.ok) { showSaveError(result.error); return; }
      stored.current = result.data;
      reset(result.data.data);
      toast.success("저장했어요");
      if (close) {
        endBulletinEdit(result.data.id);
        router.push(bulletinHref(result.data.id));
      } else if (!editingId) {
        allowBulletinEdit(result.data.id);
        setSavedId(result.data.id);
        const params = new URLSearchParams(window.location.search);
        params.set("bulletin", result.data.id);
        window.history.replaceState(null, "", `/weekly?${params}`);
      }
    } catch {
      const message = "저장 결과와 연결을 확인해 주세요. 현재 입력은 유지됩니다";
      setError("root", { type: "server", message });
      toast.error(`저장하지 못했어요 · ${message}`);
    }
  });
  const finishContent = () => navigate(3);
  const afterFamily = () => {
    if (getValues("sections").includes("senders")) return navigate(2, "senders");
    finishContent();
  };
  const afterSermon = () => {
    if (getValues("sections").includes("family")) return navigate(2, "families");
    afterFamily();
  };
  // Validate this step's fields and toast only the first problem.
  const check = async (names: FieldPath<WeeklyFormData> | FieldPath<WeeklyFormData>[]) => {
    if (await trigger(names)) return true;
    const fields = Object.fromEntries([names].flat().map(name => [name, methods.getFieldState(name).error]));
    toast.error(firstWeeklyError(fields as FieldErrors<WeeklyFormData>) ?? "입력 내용을 확인해 주세요");
    return false;
  };
  const next = async () => {
    if (step === 1) {
      if (!await check("date")) return;
      if (!editingId) methods.setValue("sermon.date", sermonDateFor(getValues("date")));
      navigate(2);
      return;
    }
    const sections = getValues("sections");
    if (view === "options") {
      if (!await check("sections")) return;
      if (sections.includes("sermon")) navigate(2, "sermon");
      else if (sections.includes("family")) navigate(2, "families");
      else afterFamily();
    } else if (view === "sermon") {
      if (await check(["sermon.date", "sermon.speaker", "sermon.title", "sermon.bible"])) navigate(2, "sermon-preview");
    } else if (view === "sermon-preview") { if (await check("sermon.content")) afterSermon(); }
    else if (view === "families") { if (await check("families")) afterFamily(); }
    else if (view === "family-card-edit") {
      if (await check(`families.${groupIndex}`)) navigate(2, "families");
    }
    else if (view === "senders") { if (await check("senders")) finishContent(); }
    else if (view === "sender-edit") { if (await check(`senders.${senderIndex}`)) navigate(2, "senders"); }
    else finishContent();
  };
  // 이전 goes to the last selected content screen before `index` (sermon → families → senders), else the type picker.
  const contentBefore = (index: number) => {
    const screens = [["sermon", "sermon-preview"], ["family", "families"], ["senders", "senders"]] as const;
    const screen = screens.slice(0, index).reverse().find(([section]) => sections.includes(section));
    if (screen) navigate(2, screen[1]); else navigate(2);
  };
  const back = () => {
    if (step === 1) leave(() => router.push(editingId ? bulletinHref(editingId) : "/home"));
    else if (step === 3) contentBefore(3);
    else if (view === "options") navigate(1);
    else if (view === "sermon") navigate(2);
    else if (view === "sermon-preview") navigate(2, "sermon");
    else if (view === "family-card-edit") navigate(2, "families");
    else if (view === "sender-edit") navigate(2, "senders");
    else if (view === "families") contentBefore(1);
    else if (view === "senders") contentBefore(2);
    else navigate(2);
  };
  const groupIndex = boundedEntryIndex(search.get("group"), families.length);
  const senderIndex = boundedEntryIndex(search.get("group"), senders.length);
  const cardParam = Number(search.get("card") ?? 0);
  const editingEntry = view === "family-card-edit" || view === "sender-edit";
  useEffect(() => { main.current?.scrollTo({ top: 0, behavior: "instant" }); }, [step, view, groupIndex, senderIndex]);
  const transitionKey = `${step}-${view}-${view.startsWith("sender") ? senderIndex : groupIndex}`;
  const heading = weeklyHeading(step, view, !!editingId);
  let nextLabel = "다음";
  if (step === 3) nextLabel = "저장";
  else if (editingEntry) nextLabel = "완료하기";

  if (search.get("intro") === "1") return <div className="home-theme fixed inset-0 z-40"><WorkIntro onComplete={finishIntro} /></div>;

  if (readyFor !== editingId) return <WeeklyLoadingScreen step={step} view={view} />;

  if (errors.root?.type === "load") return <main className="flex min-h-svh flex-1 flex-col items-center justify-center gap-4 px-6"><FieldError errors={[errors.root]} /><Button onClick={() => window.location.reload()}>다시 시도</Button><Button asChild variant="outline"><Link href="/home">대시보드로</Link></Button></main>;

  return (
    <FormProvider {...methods}>
      <SermonPagesProvider><CardPagesProvider>
      <main ref={main} inert={pending} aria-busy={pending} className="weekly-main weekly-workspace min-w-0 flex-1 pb-[100px]" data-progress-open={progressOpen} style={{ "--weekly-sidebar-offset": sidebarOffset(isMobile, state) } as React.CSSProperties}>
      <ProgressSidebar step={step} view={view} open={progressOpen} onToggle={() => setProgressOpen(value => !value)} onNavigate={navigate} loading={loading} />
      <WeeklyHeading step={weeklyIndicatorStep(step, view)} {...heading} contentKey={transitionKey} />
      <div className="weekly-content-frame" data-loading={loading} aria-busy={loadingTarget !== null}>
          <div key={transitionKey} className="weekly-content weekly-page-enter" inert={loading} aria-hidden={loading}>
            <WeeklyStepContent step={step} view={view} editingId={editingId} groupIndex={groupIndex} senderIndex={senderIndex} cardIndex={Number.isInteger(cardParam) && cardParam >= 0 ? cardParam : 0} familyCount={families.length} senderCount={senders.length} onNavigate={navigate} />

          </div>
          {loadingTarget && <div className="weekly-skeleton-layer" aria-hidden={!loading}>
            <WeeklyStepSkeleton step={loadingTarget.step} view={loadingTarget.view} />
          </div>}
          {loading && <span role="status" className="sr-only">화면을 불러오는 중이에요</span>}
      </div>
      <WeeklyFooter nextDisabled={step === 2 && view === "options" && !sections.length} onBack={back} onSave={() => save()} busy={pending} showSave={step !== 3} onNext={step !== 3 ? next : () => save(true)} nextLabel={nextLabel} />
      </main>
      </CardPagesProvider></SermonPagesProvider>
    </FormProvider>
  );
}
