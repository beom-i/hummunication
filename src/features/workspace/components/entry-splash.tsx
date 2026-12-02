"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import "./splash-motion.css";

// Rock spins up and grows (about 2.9s), then dims under the COMMUNICATION mark while the bar fills; done at 5.6s.
const motionMs = 5600;

export function EntrySplash({ ready, onComplete }: { ready: boolean; onComplete: () => void }) {
  const splash = useRef<HTMLDivElement>(null);
  const rock = useRef<HTMLDivElement>(null);
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    const el = splash.current!;
    let timer = 0, cleanup: (() => void) | undefined, cancelled = false;
    // The CSS timeline (dim, mark, bar) waits for the rock's first frame so the logo never lands before the rock has grown.
    const start = (still: boolean, delay = motionMs) => {
      if (el.dataset.started) return;
      if (still) el.dataset.still = "true";
      el.dataset.started = "true";
      timer = window.setTimeout(() => setAnimated(true), delay);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) start(true, 200);
    else {
      // three loads only for the splash; without WebGL, or if it takes over 3s, the still photo stands in.
      const slow = window.setTimeout(() => start(true), 3000);
      void import("./splash-rock").then(({ mountSplashRock }) => mountSplashRock(rock.current!, () => { window.clearTimeout(slow); start(false); })).then(
        dispose => { if (cancelled || el.dataset.still) dispose(); else cleanup = dispose; },
        () => { window.clearTimeout(slow); if (!cancelled) start(true); },
      );
      cleanup = () => window.clearTimeout(slow);
    }
    return () => { cancelled = true; window.clearTimeout(timer); cleanup?.(); };
  }, []);
  useEffect(() => {
    if (!ready || !animated) return;
    const timer = window.setTimeout(onComplete, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300);
    return () => window.clearTimeout(timer);
  }, [ready, animated, onComplete]);
  return <div ref={splash} className="entry-splash home-theme fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden" data-ready={ready} data-exiting={ready && animated} role="status" aria-label="HUMMUNICATION 불러오는 중">
    <div className="splash-rock absolute top-1/2 left-1/2 aspect-square w-[min(1100px,122svh)] -translate-1/2" aria-hidden="true">
      <Image src="/images/splash/rock-photo.webp" alt="" width={640} height={894} priority className="splash-still absolute inset-0 m-auto h-[95%] w-auto opacity-0" />
      <div ref={rock} className="absolute inset-0" />
    </div>
    <Image src="/images/splash/communication.svg" alt="" width={707} height={68} priority unoptimized className="splash-mark relative w-[min(820px,91svh,calc(100vw-48px))]" />
    <div className="splash-bar absolute bottom-[52px] h-0.5 w-40 overflow-hidden rounded-full bg-muted" aria-hidden="true"><i className="block h-full bg-home-brand" /></div>
    <button disabled={!ready} className="sr-only focus:not-sr-only focus:absolute focus:right-6 focus:bottom-6" onClick={onComplete}>시작 화면 건너뛰기</button>
  </div>;
}
