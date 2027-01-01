"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import "./template-cards.css";

export function TemplateFrame({ children, label, className = "", height = 900 }: { children: React.ReactNode; label: string; className?: string; height?: number }) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      frame.current?.querySelectorAll<HTMLElement>("[data-fit-height], [data-fit-width]").forEach(container => {
        const text = container.hasAttribute("data-fit-text") ? [container] : Array.from(container.querySelectorAll<HTMLElement>("[data-fit-text]"));
        text.forEach(element => element.style.removeProperty("font-size"));
        const sizes = text.map(element => parseFloat(getComputedStyle(element).fontSize));
        for (let scale = 0.98; scale >= 0.04 && ((container.dataset.fitHeight && container.offsetHeight > Number(container.dataset.fitHeight)) || (container.hasAttribute("data-fit-width") && container.scrollWidth > container.clientWidth)); scale -= 0.02) {
          text.forEach((element, i) => element.style.fontSize = `${sizes[i] * scale}px`);
        }
      });
    });
    return () => { cancelled = true; };
  }, [children]);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => node.style.setProperty("--template-scale", String(entry.contentRect.width / 720)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={frame} className={`news-card template-card ${className}`} style={{ aspectRatio: `720 / ${height}` }} role="img" aria-label={label}>
    <div className="template-sheet" data-export-html data-export-width="720" data-export-height={height} style={{ height }}>{children}</div>
  </div>;
}

// Raster art (.webp) is stored at the largest export size (4x). Previews load a resized srcset;
// overrideSrc keeps the full file in src, which is what html-to-image exports.
export function TemplateAsset({ name, x, y, width, height }: { name: string; x: number; y: number; width: number; height: number }) {
  const src = `/images/templates/${name}`;
  return <span className="template-asset" style={{ left: x, top: y }}><Image src={src} alt="" width={width} height={height} style={{ width, height }} {...(name.endsWith(".webp") ? { overrideSrc: src, sizes: "540px" } : { unoptimized: true })} /></span>;
}
