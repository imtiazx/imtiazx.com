"use client";

import { useEffect, useRef } from "react";

/** A few silent seconds that play while on screen. A still picture for anyone who prefers less motion. */
export function Loop({ src, poster, alt }: { src: string; poster: string; alt: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current!;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()), {
      threshold: 0.3,
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={video} src={src} poster={poster} width={1600} height={900} aria-label={alt} muted loop playsInline preload="none" />;
}
