"use client";

import { useFormContext, useWatch } from "react-hook-form";
import type { WeeklyFormData } from "../schemas";
import { TemplateAsset, TemplateFrame } from "./template-frame";
import { useSermonPages } from "./sermon-pages";
import { CroppedPhoto } from "@/features/files/components/photo-crop";
import { unquoted } from "@/features/bulletins/utils/format";

export function SermonCard({ index }: { index: number }) {
  const { control } = useFormContext<WeeklyFormData>();
  const sermon = useWatch({ control, name: "sermon" });
  const thumbnail = useWatch({ control, name: "sermonThumbnail" });
  const { pages } = useSermonPages();
  const title = unquoted(sermon.title);
  return <TemplateFrame label={`설교 정리 ${index === 0 ? "표지" : `${index + 1}페이지`}`} className={index ? "sermon-html-card" : "sermon-cover-card"}>
    <TemplateAsset name={index > 0 ? "sermon-page-art.webp" : "sermon-cover-art.webp"} x={0} y={0} width={720} height={900} />
    {index > 0 ? <>
      <div className="sermon-sheet-paper" />
      <div className="sermon-sheet-body sermon-rich-text" dangerouslySetInnerHTML={{ __html: pages[index - 1] ?? "" }} />
    </> : <>
      <div className="sermon-cover-content" data-fit-height="675">
        <p className="sermon-cover-meta" data-fit-text>{sermon.date.replaceAll("-", ".")} HUB 주일 예배{sermon.speaker && <> | {sermon.speaker}</>}</p>
        <svg width="536" height="301" viewBox="0 0 536 301">{thumbnail && <CroppedPhoto source={thumbnail} edit={sermon.thumbnailEdit} aspect={16 / 9} width={536} height={301} label="설교 썸네일" />}</svg>
        <p className="sermon-cover-title" data-fit-text>{title && <><span>“</span>{title}<span>”</span></>}{sermon.bible && <><br />({sermon.bible})</>}</p>
      </div>
    </>}
    <div className="sermon-sheet-footer"><TemplateAsset name={index > 0 ? "sermon-page-footer.svg" : "sermon-cover-footer.svg"} x={266} y={15} width={188} height={15} /></div>
  </TemplateFrame>;
}
