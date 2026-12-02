"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type Props = {
  label: string;
  navigationLabel: string;
  index: number;
  count: number;
  onNavigate: (index: number) => void;
  children: React.ReactNode;
};

const zoomLevels = [0.5, 0.75, 1, 1.5, 2];

export function CardPreview({ label, navigationLabel, index, count, onNavigate, children }: Props) {
  const [fonts, setFonts] = useState<{ body: string; card: string } | null>(null);
  const [zoom, setZoom] = useState(2);
  const open = fonts !== null;
  // Listen on the document: a disabled arrow drops focus out of the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" && index > 0) onNavigate(index - 1);
      if (event.key === "ArrowRight" && index + 1 < count) onNavigate(index + 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, index, count, onNavigate]);
  const arrows = (inset: boolean) => <>
    <Button variant="outline" size="icon-lg" className={`preview-nav weekly-card-arrow ${inset ? "left-2" : "left-0"}`} aria-label={`이전 ${navigationLabel}`} disabled={index === 0} onClick={() => onNavigate(index - 1)}><Image src="/images/weekly/23c16.svg" alt="" width={20} height={20} /></Button>
    <Button variant="outline" size="icon-lg" className={`preview-nav weekly-card-arrow ${inset ? "right-2" : "right-0"}`} aria-label={`다음 ${navigationLabel}`} disabled={index + 1 >= count} onClick={() => onNavigate(index + 1)}><Image src="/images/weekly/12acf.svg" alt="" width={20} height={20} /></Button>
  </>;
  return <><section className="weekly-preview-panel weekly-paged-preview" aria-label={label}>
    <h2 className="mb-4 text-lg font-bold">카드뉴스 미리보기</h2>
    <div className="weekly-preview-stage px-6 py-7">
      <div className="relative px-10">
        <button type="button" aria-label={`${navigationLabel} 크게 보기`} className="weekly-preview-card mx-auto block w-full max-w-[300px] rounded-2xl text-left outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring" onClick={event => {
          const style = getComputedStyle(event.currentTarget);
          setFonts({ body: style.getPropertyValue("--font-home-body"), card: style.getPropertyValue("--font-card-body") });
        }}>{children}</button>
        {arrows(false)}
      </div>
      <p className="mx-auto mt-3 w-fit rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground" aria-live="polite">{index + 1}/{count}</p>
    </div>
  </section><Dialog open={open} onOpenChange={open => { if (!open) { setFonts(null); setZoom(2); } }}>
    <DialogContent style={{ "--font-home-body": fonts?.body, "--font-card-body": fonts?.card } as React.CSSProperties} className="weekly-popover max-h-[95svh] overflow-y-auto sm:max-w-[620px]">
      <DialogHeader><DialogTitle>{navigationLabel} {index + 1}/{count}</DialogTitle><DialogDescription>입력한 내용의 미리보기예요.</DialogDescription></DialogHeader>
      {fonts && <div className="relative">
        <div className="max-h-[65svh] overflow-auto rounded-2xl bg-muted p-4">
          <div className="mx-auto" style={{ width: `calc(min(480px, 52svh, 100%) * ${zoomLevels[zoom]})` }}>{children}</div>
        </div>
        {arrows(true)}
      </div>}
      <div className="flex items-center justify-center gap-2" role="group" aria-label="확대 비율">
        <Button variant="outline" size="icon" className="rounded-full" aria-label="축소" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}><Minus /></Button>
        <span className="w-14 text-center text-sm tabular-nums" aria-live="polite">{zoomLevels[zoom] * 100}%</span>
        <Button variant="outline" size="icon" className="rounded-full" aria-label="확대" disabled={zoom === zoomLevels.length - 1} onClick={() => setZoom(zoom + 1)}><Plus /></Button>
      </div>
    </DialogContent>
  </Dialog></>;
}
