"use client";

import { useEffect, useRef } from "react";
import { sit } from "@/lib/screen";

/** A few silent seconds that play while on screen. A still picture for anyone who prefers less motion. */
export function Loop({ src, poster, alt }: { src: string; poster: string; alt: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => sit(video.current!).leave, []);
  return <video ref={video} src={src} poster={poster} width={1600} height={900} aria-label={alt} muted loop playsInline preload="none" />;
}
