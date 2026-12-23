"use client";

import { useEffect, useState } from "react";
import { headline } from "@/content/site";
import { Loose } from "./Loose";

/** The first thing anyone reads. The number goes up every time the world next to it breaks. */
export function Headline() {
  const [times, setTimes] = useState<number>(headline.times);
  useEffect(() => {
    const up = () => setTimes((n) => n + 1);
    addEventListener("burst", up);
    return () => removeEventListener("burst", up);
  }, []);
  return <Loose as="h1" text={headline.text(times)} aria-label={headline.text(headline.times).replace("\n", " ")} />;
}
