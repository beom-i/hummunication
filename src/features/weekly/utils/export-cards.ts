import { preparePhoto } from "@/features/files/utils/photo-optimization";
import { storedZip } from "@/lib/stored-zip";
import { getFontEmbedCSS, toCanvas } from "html-to-image";

// Finder order: 01 thumbnail, 02 cover, 03 sermon, 04 family (00 = shared cover), 05 sender.
const filePrefixes = [["bulletin-thumbnail", "01"], ["bulletin-cover", "02"], ["sermon-", "03"], ["family-", "04"], ["sender-", "05"]];
export function cardFileName(id: string) {
  const prefix = filePrefixes.find(([start]) => id.startsWith(start))?.[1];
  return `${prefix} ${id === "family-cover" ? "family-00" : id}.jpg`;
}

// At 4x, 0.85 scores about 90 (SSIMULACRA2) at phone size, within 1 point of 0.9, and is about 20% smaller.
function canvasBytes(canvas: HTMLCanvasElement) {
  const binary = atob(canvas.toDataURL("image/jpeg", 0.85).split(",")[1]);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

// html-to-image embeds only url() fonts. Without next/font's local() fallback face, letters Pretendard lacks
// (Hebrew in sermons) switch fonts in the file and lines break differently from the preview.
function localFontFaces() {
  return Array.from(document.styleSheets).flatMap(sheet => { try { return Array.from(sheet.cssRules); } catch { return []; } })
    .filter(rule => rule instanceof CSSFontFaceRule && !rule.style.getPropertyValue("src").includes("url("))
    .map(rule => rule.cssText).join("\n");
}

// JPG only: textured cards stay small at high scales, where PNG grows past 10MB. scale 2–4 → 1440–2880px wide.
export const exportScales = [2, 3, 4] as const;
export type ExportScale = (typeof exportScales)[number];

export async function exportCards(ids: string[], scale: ExportScale, zip: boolean, date: string) {
  await document.fonts.ready;
  const html = document.querySelector<HTMLElement>("[data-export-html]");
  if (!html || !ids.length) throw new Error("Preview unavailable");
  const fontEmbedCSS = `${localFontFaces()}\n${await getFontEmbedCSS(html.closest("section") ?? html)}`;
  // html-to-image floors font-size and subtracts 0.1px; the shorthand preserves the measured size.
  const includeStyleProperties = ["font", ...Array.from(getComputedStyle(html)).filter(property => property !== "font-size")];
  const files = [];
  for (const id of ids) {
    const sheet = document.querySelector<HTMLElement>(`[data-artifact-id="${id}"] [data-export-html]`);
    if (!sheet) throw new Error("Preview unavailable");
    // Resolve output-quality sources before html-to-image snapshots nested photo SVGs.
    await Promise.all(Array.from(sheet.querySelectorAll<SVGImageElement>("image[data-photo-original]")).map(async image => {
      const source = image.getAttribute("data-photo-original")!;
      const quality = Number(image.getAttribute("data-photo-quality"));
      if (quality === 0.85 || quality === 0.65) image.setAttribute("href", (await preparePhoto(source, quality)).source);
    }));
    const width = Number(sheet.dataset.exportWidth), height = Number(sheet.dataset.exportHeight);
    const canvas = await toCanvas(sheet, { width, height, canvasWidth: width, canvasHeight: height, pixelRatio: scale, fontEmbedCSS, includeStyleProperties, style: { transform: "none", position: "relative", left: "0", top: "0" } });
    files.push({ name: cardFileName(id), data: canvasBytes(canvas) });
  }
  const data = zip ? storedZip(files) : files[0].data;
  const url = URL.createObjectURL(new Blob([new Uint8Array(data)], { type: zip ? "application/zip" : "image/jpeg" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = zip ? `hub-weekly-${date}.zip` : files[0].name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
