"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { startLoose } from "@/lib/loose";

/** Turns the spring physics on for every page, and says when the dust has settled. */
export function Physics() {
  const path = usePathname();
  const [note, setNote] = useState("");
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const stop = startLoose((s) => {
      setNote(`Back to business in ${s.toFixed(1)} seconds.`);
      clearTimeout(t);
      t = setTimeout(() => setNote(""), 3600);
    });
    return () => {
      clearTimeout(t);
      stop();
    };
  }, [path]);
  return (
    <p className="settled" role="status" data-on={Boolean(note)}>
      {note}
    </p>
  );
}
