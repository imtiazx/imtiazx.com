"use client";

import { useEffect, useRef, useState } from "react";
import { getFilm } from "@/content/films";
import { sound } from "@/lib/sound";

/** The longer cut of a film. Starts silent as it scrolls in, and one tap restarts it with sound. */
export function FilmCut({ id }: { id: string }) {
  const film = getFilm(id);
  const video = useRef<HTMLVideoElement>(null);
  const [loud, setLoud] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v || loud) return;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()), {
      threshold: 0.4,
    });
    io.observe(v);
    return () => io.disconnect();
  }, [loud]);

  if (!film) return null;
  const listen = () => {
    const v = video.current!;
    // One soundtrack at a time.
    sound.hush();
    v.muted = false;
    v.loop = false;
    v.currentTime = 0;
    setLoud(true);
    void v.play();
  };
  return (
    <figure className="film">
      <div className="film-frame">
        <video
          ref={video}
          src={`/films/${film.id}.mp4`}
          poster={`/films/${film.id}-poster.webp`}
          aria-label={film.posterAlt}
          muted={!loud}
          loop
          controls={loud}
          playsInline
          preload="none"
        />
        {!loud && (
          <button type="button" className="btn film-listen" onClick={listen}>
            Play with sound
          </button>
        )}
      </div>
      <figcaption>
        <span>{film.line}</span>
        {film.post && (
          <a href={film.post} target="_blank" rel="noopener noreferrer">
            Full film on Twitter
          </a>
        )}
      </figcaption>
    </figure>
  );
}
