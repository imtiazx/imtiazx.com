"use client";

import { useEffect } from "react";
import { site } from "@/content/site";

/** Leave the tab and it breaks. Come back and it works again. */
export function TabTitle() {
  useEffect(() => {
    let was = "";
    const change = () => {
      if (document.hidden) {
        was = document.title;
        document.title = site.away;
      } else if (was && document.title === site.away) document.title = was;
    };
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  return null;
}
