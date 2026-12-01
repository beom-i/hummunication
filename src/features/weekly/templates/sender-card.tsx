"use client";

import { useFormContext, useWatch } from "react-hook-form";
import type { WeeklyFormData } from "../schemas";
import { TemplateAsset, TemplateFrame } from "./template-frame";
import { CardTextRows, useCardPages } from "./card-pages";
import { TemplateTexture } from "./family-card";

export function SenderCard({ index, page = 0 }: { index: number; page?: number }) {
  const { control } = useFormContext<WeeklyFormData>();
  const sender = useWatch({ control, name: `senders.${index}` });
  const { senders } = useCardPages();
  const name = [sender?.generation && `${sender.generation}기`, sender?.name].filter(Boolean).join(" ");
  return <TemplateFrame label="파송자 카드뉴스" className="sender-card">
    <TemplateTexture name="family-v2/card-texture.jpg" className="sender-texture" width={1215} height={797} nativeWidth={2430} nativeHeight={1594} />
    <TemplateAsset name="family-v2/sender-title.svg" x={215.4135} y={63} width={289.173} height={109.866} />
    <p className="sender-card-name" data-fit-width data-fit-text>{name && `( ${name} )`}</p>
    <TemplateAsset name="family-v2/sender-line.svg" x={-99} y={283.866} width={918} height={2} />
    <div className="sender-card-prayers"><CardTextRows rows={senders[index]?.[page] ?? []} /></div>
  </TemplateFrame>;
}
