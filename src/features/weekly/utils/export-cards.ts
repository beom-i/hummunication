import { preparePhoto } from "@/features/files/utils/photo-optimization";
import { storedZip } from "@/lib/stored-zip";
import { getFontEmbedCSS, toCanvas } from "html-to-image";

// Finder order: 01 thumbnail, 02 cover, 03 sermon, 04 family (00 = shared cover), 05 sender.
const filePrefixes = [["bulletin-thumbnail", "01"], ["bulletin-cover", "02"], ["sermon-", "03"], ["family-", "04"], ["sender-", "05"]];
export function cardFileName(id: string, format: "png" | "jpeg") {
  const prefix = filePrefixes.find(([start]) => id.startsWith(start))?.[1];
  return `${prefix} ${id === "family-cover" ? "family-00" : id}.${format === "jpeg" ? "jpg" : "png"}`;
}

function canvasBytes(canvas: HTMLCanvasElement, format: "png" | "jpeg") {
  const binary = atob(canvas.toDataURL(`image/${format}`, 0.95).split(",")[1]);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

// Render at 3x for sharp text; a file over the cap (textured PNGs) is redrawn smaller until it fits.
const exportScale = 3;
const maxFileBytes = 1_900_000; // Finder counts 1MB as 1,000,000 bytes; stay visibly under "2 MB".
function fittedBytes(canvas: HTMLCanvasElement, format: "png" | "jpeg") {
  let data = canvasBytes(canvas, format);
  let scale = 1;
  while (data.length >= maxFileBytes && scale > 1 / exportScale) {
    scale = Math.max(1 / exportScale, scale * Math.sqrt(maxFileBytes / data.length) * 0.95);
    const smaller = document.createElement("canvas");
    smaller.width = Math.round(canvas.width * scale);
    smaller.height = Math.round(canvas.height * scale);
    const context = smaller.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(canvas, 0, 0, smaller.width, smaller.height);
    data = canvasBytes(smaller, format);
  }
  return data;
}

export async function exportCards(ids: string[], format: "png" | "jpeg", zip: boolean, date: string) {
  await document.fonts.ready;
  const html = document.querySelector<HTMLElement>("[data-export-html]");
  if (!html || !ids.length) throw new Error("Preview unavailable");
  const fontEmbedCSS = await getFontEmbedCSS(html.closest("section") ?? html);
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
    const canvas = await toCanvas(sheet, { width, height, canvasWidth: width, canvasHeight: height, pixelRatio: exportScale, fontEmbedCSS, includeStyleProperties, style: { transform: "none", position: "relative", left: "0", top: "0" } });
    files.push({ name: cardFileName(id, format), data: fittedBytes(canvas, format) });
  }
  const data = zip ? storedZip(files) : files[0].data;
  const url = URL.createObjectURL(new Blob([new Uint8Array(data)], { type: zip ? "application/zip" : `image/${format}` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = zip ? `hub-weekly-${date}.zip` : files[0].name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
