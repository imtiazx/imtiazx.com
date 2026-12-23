"use client";

import { type VideoHTMLAttributes, useEffect, useRef } from "react";
import { sit } from "@/lib/screen";

/** A plain player with its own controls. Still takes turns with the films. */
export function ArtVideo(props: VideoHTMLAttributes<HTMLVideoElement>) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => sit(video.current!, true).leave, []);
  return <video ref={video} {...props} />;
}
