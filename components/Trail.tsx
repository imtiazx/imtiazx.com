"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

interface Stop {
  el: HTMLElement;
  name: string;
}

/**
 * Answers "where am I?" on every page. Any element with `data-stop` is a stop.
 * The current one is named next to the logo, and wide screens also get the
 * whole route as a line of dots on the right.
 */
export function Trail() {
  const path = usePathname().replace(/(.)\/$/, "$1");
  const [stops, setStops] = useState<Stop[]>([]);
  const [at, setAt] = useState(0);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const found = [...document.querySelectorAll<HTMLElement>("[data-stop]")].map((el) => ({ el, name: el.dataset.stop! }));
    setStops(found);
    let queued = 0;
    const read = () => {
      queued = 0;
      const line = innerHeight * 0.45;
      let now = 0;
      found.forEach((s, i) => s.el.getBoundingClientRect().top <= line && (now = i));
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = found.length - 1;
      setAt(now);
    };
    let rest: ReturnType<typeof setTimeout>;
    const queue = () => (queued ||= requestAnimationFrame(read));
    // Shows while you scroll, then gets out of the way.
    const roll = () => {
      queue();
      setMoving(true);
      clearTimeout(rest);
      rest = setTimeout(() => setMoving(false), 1100);
    };
    read();
    addEventListener("scroll", roll, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(queued);
      clearTimeout(rest);
      removeEventListener("scroll", roll);
      removeEventListener("resize", queue);
    };
  }, [path]);

  const home = path === "/";
  const page = home ? null : path.startsWith("/work") ? { name: "Builds", href: "/#builds" } : path === "/lab" ? { name: "Lab", href: "/lab" } : path === "/resume" ? { name: "Resume", href: "/resume" } : null;
  const here = stops[at]?.name;
  // The first stop is the top of the page, which the page name already covers.
  const leaf = at > 0 || path.startsWith("/work") ? here : null;

  const go = (i: number) => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = stops[i].el;
    const gap = i === 0 ? 0 : parseFloat(getComputedStyle(el).paddingTop) - 96;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY + Math.max(0, gap) - (gap > 0 || i === 0 ? 0 : 80), behavior: calm ? "auto" : "smooth" });
  };

  return (
    <>
      <p className="crumb">
        {page && <Link href={page.href}>{page.name}</Link>}
        {leaf && <span key={leaf}>{leaf}</span>}
      </p>
      {stops.length > 2 && (
        <nav className="trail" data-moving={moving} aria-label="On this page">
          {stops.map((s, i) => (
            <button key={s.name} type="button" aria-current={i === at ? "location" : undefined} data-done={i < at} onClick={() => go(i)}>
              <span>{s.name}</span>
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
