"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

// The splash rock on its own: it keeps spinning until the page closes. Still photo when motion is reduced or WebGL is unavailable.
export function SplashLoop() {
  const rock = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(false);
  useEffect(() => {
    let cleanup: (() => void) | undefined, cancelled = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mount = reduced ? Promise.reject() : import("./splash-rock").then(({ mountSplashRock }) => mountSplashRock(rock.current!, () => {}));
    mount.then(dispose => { if (cancelled) dispose(); else cleanup = dispose; }, () => { if (!cancelled) setStill(true); });
    return () => { cancelled = true; cleanup?.(); };
  }, []);
  return <main className="home-theme fixed inset-0 grid place-items-center overflow-hidden" aria-label="돌 회전">
    <div className="relative aspect-square w-[min(92svh,92vw)]">
      {still ? <Image src="/images/splash/rock-photo.webp" alt="" width={640} height={894} priority className="absolute inset-0 m-auto h-[95%] w-auto" /> : <div ref={rock} className="absolute inset-0" />}
    </div>
  </main>;
}
