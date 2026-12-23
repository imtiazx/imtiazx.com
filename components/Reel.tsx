"use client";

import { useEffect, useRef, useState } from "react";
import { films } from "@/content/films";
import { sound } from "@/lib/sound";
import { GlideLink } from "./GlideLink";
import { Loose } from "./Loose";

const list = films.filter((f) => f.published);

/**
 * One big screen that plays the best few seconds of each film and moves on by
 * itself. The light around it comes from the film.
 */
export function Reel() {
  const box = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(false);
  const [paused, setPaused] = useState(false);
  const film = list[at];

  useEffect(() => {
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = videos.current[at];
    if (!v) return;
    videos.current.forEach((o, i) => i !== at && o?.pause());
    if (!seen || paused) return v.pause();
    v.play().catch(() => setPaused(true));
    // Have the next film ready, so the change is instant.
    const next = videos.current[(at + 1) % list.length];
    const warm = setTimeout(() => next && (next.preload = "auto"), 1500);
    const ctx = glow.current!.getContext("2d")!;
    let raf = 0;
    let n = 0;
    const paint = () => {
      raf = requestAnimationFrame(paint);
      const bar = bars.current[at];
      if (bar && v.duration) bar.style.transform = `scaleX(${v.currentTime / v.duration})`;
      if (n++ % 4 === 0 && v.readyState > 1) {
        ctx.globalAlpha = 0.2;
        ctx.drawImage(v, 0, 0, 32, 18);
      }
    };
    paint();
    return () => {
      clearTimeout(warm);
      cancelAnimationFrame(raf);
    };
  }, [at, seen, paused]);

  const show = (i: number) => {
    const v = videos.current[i];
    if (v) v.currentTime = 0;
    bars.current.forEach((b) => b && (b.style.transform = "scaleX(0)"));
    setAt(i);
  };

  return (
    <section className="wrap section reel" id="films" data-stop="Films">
      <div className="split-head">
        <Loose text="Proof that it moves." />
        <div className="lead-stack">
          <p className="lead">I like building things. I also like filming them. These are the good seconds.</p>
          <GlideLink className="btn quiet" href="/lab">
            Open the Lab
          </GlideLink>
        </div>
      </div>
      <div ref={box} className="reel-stage">
        <canvas ref={glow} className="reel-glow" width={32} height={18} aria-hidden="true" />
        <div className="reel-screen">
          {list.map((f, i) => (
            <video
              key={f.id}
              ref={(el) => {
                videos.current[i] = el;
              }}
              src={`/films/${f.id}-loop.mp4`}
              poster={`/films/${f.id}-poster.webp`}
              data-on={i === at}
              aria-hidden={i !== at}
              aria-label={f.posterAlt}
              muted
              playsInline
              preload="none"
              onEnded={() => i === at && show((at + 1) % list.length)}
            />
          ))}
          <button type="button" className="reel-pause" onClick={() => setPaused((p) => !p)}>
            {paused ? "Play" : "Pause"}
          </button>
        </div>
      </div>
      <div className="reel-names" role="group" aria-label="Choose a film">
        {list.map((f, i) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={i === at}
            onClick={() => {
              show(i);
              sound.tap();
            }}
          >
            <span className="reel-bar" aria-hidden="true">
              <span
                ref={(el) => {
                  bars.current[i] = el;
                }}
              />
            </span>
            {f.title}
          </button>
        ))}
      </div>
      <div className="reel-about" key={film.id}>
        <p className="reel-line">{film.line}</p>
        <p className="reel-links">
          <span>{film.status}</span>
          <GlideLink href={film.page}>Watch with sound</GlideLink>
          {film.post && (
            <a href={film.post} target="_blank" rel="noopener noreferrer">
              Full film on Twitter
            </a>
          )}
        </p>
      </div>
    </section>
  );
}
