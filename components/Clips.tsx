"use client";

import { Loose } from "@/components/Loose";
import { useEffect, useRef } from "react";
import { films, type Film } from "@/content/films";

function Clip({ film }: { film: Film }) {
  const video = useRef<HTMLVideoElement>(null);

  // Plays silently while on screen, unless the visitor prefers less motion or
  // is saving data. Then it waits, with controls.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.controls = true;
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => (v.controls = true));
        else v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <figure className="clip">
      <div className="clip-frame">
        {film.src ? (
          <video ref={video} src={film.src} poster={film.poster} muted loop playsInline preload="none" aria-label={film.posterAlt} />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={film.poster} alt={film.posterAlt} loading="lazy" decoding="async" />
            <p className="clip-soon">{film.soon}</p>
          </>
        )}
      </div>
      <figcaption>
        <h3>{film.title}</h3>
        <p>{film.line}</p>
      </figcaption>
    </figure>
  );
}

export function Clips() {
  return (
    <section className="wrap section" id="clips">
      <div className="split-head">
        <Loose text="Proof that it moves." />
      </div>
      <div className="clips">
        {films.filter((f) => f.published).map((f) => (
          <Clip key={f.id} film={f} />
        ))}
      </div>
    </section>
  );
}
