"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loose } from "@/components/Loose";
import { years } from "@/content/career";
import { sound } from "@/lib/sound";

/**
 * Every year on one screen. The big number rolls like an odometer: once through
 * by itself, or straight to whichever year you point at.
 */
export function Years() {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(false);
  /** Off for good as soon as the visitor picks a year, or when the last one is reached. */
  const [auto, setAuto] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAuto(true);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.6 });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  const pick = (i: number) => {
    setAuto(false);
    if (i !== at) sound.tap();
    setAt(i);
  };
  const running = auto && at < years.length - 1;

  return (
    <section className="wrap section years" id="years" data-stop="Years">
      <div className="split-head">
        <Loose text="Seven years, one of them imaginary." />
        <p className="lead">
          <Link className="text-link" href="/resume">
            The sensible version is on my resume
          </Link>
        </p>
      </div>
      <div ref={box}>
        <div className="years-now">
          <p className="year" data-loading={years[at].loading} aria-hidden="true">
            202
            <span className="year-roll">
              <span style={{ transform: `translateY(${-at}em)` }}>
                {years.map((y) => (
                  <span key={y.year}>{y.year % 10}</span>
                ))}
              </span>
            </span>
          </p>
          <ol className="years-text">
            {years.map((y, i) => (
              <li key={y.year} data-on={i === at}>
                <h3>
                  <span className="sr">{y.year}: </span>
                  {y.title}
                </h3>
                <p>{y.body}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="years-dial" role="group" aria-label="Choose a year">
          {years.map((y, i) => (
            <button
              key={y.year}
              type="button"
              aria-pressed={i === at}
              onClick={() => pick(i)}
              onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}
            >
              <span className="reel-bar" aria-hidden="true">
                <span
                  data-state={i < at ? "done" : i > at ? "todo" : running ? "run" : "done"}
                  data-seen={seen}
                  onAnimationEnd={() => i === at && setAt(i + 1)}
                />
              </span>
              <span>
                <span className="years-century">20</span>
                {y.year % 100}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
