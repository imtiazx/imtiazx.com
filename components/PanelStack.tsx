"use client";

import type { FocusEvent, ReactNode } from "react";

/**
 * On wide screens the panels stick and stack, so an earlier panel can sit
 * underneath a later one. When keyboard focus lands in a covered panel, this
 * scrolls that panel back into the open.
 */
export function PanelStack({ children }: { children: ReactNode }) {
  const reveal = (e: FocusEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const panel = target.closest<HTMLElement>(".panel");
    if (!panel || getComputedStyle(panel).position !== "sticky") return;
    const b = target.getBoundingClientRect();
    const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    if (top && panel.contains(top)) return;
    const stack = e.currentTarget;
    const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
    let y = stack.getBoundingClientRect().top + scrollY;
    for (const p of stack.children) {
      if (p === panel) break;
      y += (p as HTMLElement).offsetHeight + gap;
    }
    scrollTo({ top: y - parseFloat(getComputedStyle(panel).top), behavior: "instant" });
  };
  return (
    <div className="panels" onFocus={reveal}>
      {children}
    </div>
  );
}
