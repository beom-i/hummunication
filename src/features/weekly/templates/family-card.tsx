"use client";

import Image from "next/image";
import { useFormContext, useWatch } from "react-hook-form";
import type { WeeklyFormData } from "../schemas";
import { TemplateAsset, TemplateFrame } from "./template-frame";
import { newFamily } from "../schemas";
import { CroppedPhoto } from "@/features/files/components/photo-crop";
import { CardTextRows, useCardPages } from "./card-pages";

// Figma rotates/flips the texture layers; the span is the unrotated layer, the wrapper its bounding box.
export function TemplateTexture({ name, className, width, height, nativeWidth, nativeHeight }: { name: string; className: string; width: number; height: number; nativeWidth: number; nativeHeight: number }) {
  return <span className={`template-texture ${className}`}><span style={{ width, height }}><Image src={`/images/templates/${name}`} alt="" width={nativeWidth} height={nativeHeight} unoptimized /></span></span>;
}

const heading = [
  { name: "answer-b7482.svg", x: 76.0555, y: 72.73, width: 55.3286, height: 77.2783 },
  { name: "answer-64c19.svg", x: 135.231, y: 81.53, width: 64.5776, height: 53.7052 },
  { name: "answer-30bb6.svg", x: 195.8645, y: 72.73, width: 65.2109, height: 77.2943 },
  { name: "answer-5e5ad.svg", x: 289.047, y: 78.21, width: 64.5464, height: 70.1667 },
  { name: "answer-9d698.svg", x: 352.841, y: 78.43, width: 64.2185, height: 69.2085 },
  { name: "answer-0c70a.svg", x: 444.843, y: 72.74, width: 51.4344, height: 77.2862 },
  { name: "answer-50b20.svg", x: 503.104, y: 75.15, width: 64.2522, height: 71.5864 },
  { name: "answer-74ab8.svg", x: 590.7, y: 88.42, width: 52.2998, height: 48.5641 },
];

// "사랑" → "사랑순"; names already ending in 순 stay as typed.
function groupTitle(name: string) {
  const trimmed = name.trim();
  return !trimmed || trimmed.endsWith("순") ? trimmed : `${trimmed}순`;
}

export function FamilyCard({ index, groupIndex = 0 }: { index: number; groupIndex?: number }) {
  const { control } = useFormContext<WeeklyFormData>();
  const group = useWatch({ control, name: `families.${groupIndex}` }) ?? newFamily();
  const { families } = useCardPages();
  let variant = "family-answer-card";
  let content = <>
      <TemplateTexture name="family-v2/card-texture.jpg" className="family-answer-texture" width={1215} height={797} nativeWidth={2430} nativeHeight={1594} />
      {heading.map(glyph => <TemplateAsset key={glyph.name} {...glyph} name={`family-v2/${glyph.name}`} />)}
      <TemplateAsset name="family-v2/answer-line.svg" x={-99} y={221} width={918} height={2} />
      <div className="family-card-answers"><CardTextRows rows={families[groupIndex]?.[index - 2] ?? []} /></div>
    </>;
  if (index === 0) {
    variant = "family-cover-card";
    // Fully static (the "27" badge is fixed by design) and built with Figma texture effects CSS can't reproduce,
    // so the cover is Figma's own render, exported at 4x.
    content = <TemplateAsset name="family-v2/cover.webp" x={0} y={0} width={720} height={900} />;
  } else if (index === 1) {
    variant = "family-photo-card";
    content = <>
      <TemplateTexture name="family-v2/photo-paper.jpg" className="family-photo-texture" width={1371} height={914} nativeWidth={2070} nativeHeight={1380} />
      <TemplateAsset name="family-v2/photo-brackets.svg" x={79} y={537.744} width={561.127} height={161.64} />
      <p className="family-photo-group" data-fit-width data-fit-text>{groupTitle(group.name)}</p>
      <TemplateAsset name="family-v2/photo-title-1.svg" x={205.9266} y={137} width={308.423} height={115.377} />
      <TemplateAsset name="family-v2/photo-title-2.svg" x={50} y={283.0474} width={619.783} height={117.953} />
      <TemplateAsset name="family-v2/photo-welcome.svg" x={44.867} y={52.864} width={111} height={17} />
      <TemplateAsset name="family-v2/photo-new-family.svg" x={530.982} y={52.864} width={143} height={17} />
      <svg className="family-photo-image" width="400" height="225" viewBox="0 0 400 225">{group.photo && <CroppedPhoto source={group.photo} edit={group.photo_edit} aspect={16 / 9} width={400} height={225} label="순 단체사진" />}</svg>
      <span className="family-photo-sprout"><TemplateAsset name="family-v2/photo-sprout.svg" x={-3.895} y={-5.475} width={67.6103} height={64.2693} /></span>
    </>;
  }
  return <TemplateFrame label={`새가족 문답 ${index === 0 ? "표지" : `${index + 1}페이지`}`} className={`family-card ${variant}`}>
    {content}
  </TemplateFrame>;
}
