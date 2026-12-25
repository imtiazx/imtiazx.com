import { Loose } from "@/components/Loose";
import type { Metadata } from "next";
import { ArtVideo } from "@/components/ArtVideo";
import { FilmCut } from "@/components/FilmCut";
import { GlideLink } from "@/components/GlideLink";
import { NextStop } from "@/components/NextStop";
import { Picture } from "@/components/Picture";
import { experiments } from "@/content/lab";

export const metadata: Metadata = {
  title: "Lab",
  description: "Mizan, a hands-on AI evaluation lab, plus films, research and early AI art from Imtiaz.",
};

export default function Lab() {
  return (
    <main id="main" className="page">
      <header className="wrap case-head" data-stop="Lab">
        <Loose as="h1" text="Lab" />
        <p className="lead">An evaluation lab you can play with, films, research and early AI art.</p>
        <nav className="lab-index" aria-label="In the Lab">
          {experiments.map((e) => (
            <a key={e.id} href={`#${e.id}`}>
              {e.title}
            </a>
          ))}
        </nav>
      </header>
      <div className="wrap lab">
        {experiments.map((e) => (
          <article key={e.id} id={e.id} data-stop={e.title} data-media={e.film ? "film" : (e.media?.kind ?? "none")}>
            <div className="lab-copy">
              <h2>{e.title}</h2>
              <p className="when">{e.when}</p>
              {e.body.map((b) => (
                <p key={b}>{b}</p>
              ))}
              {e.note && <p className="lab-note">{e.note}</p>}
              {e.more && (
                <p>
                  {e.more.outside ? (
                    <a className="text-link" href={e.more.href}>
                      {e.more.label}
                    </a>
                  ) : (
                    <GlideLink className="text-link" href={e.more.href}>
                      {e.more.label}
                    </GlideLink>
                  )}
                </p>
              )}
            </div>
            {e.film && <FilmCut id={e.film} />}
            {e.media?.kind === "image" && <Picture {...e.media} sizes="(min-width: 900px) 55vw, 92vw" />}
            {e.media?.kind === "video" && (
              <ArtVideo
                src={e.media.src}
                poster={e.media.poster}
                width={e.media.width}
                height={e.media.height}
                aria-label={e.media.alt}
                controls
                playsInline
                preload="none"
              />
            )}
          </article>
        ))}
      </div>
      <NextStop href="/resume" name="Resume" line="The sensible version of all this." />
    </main>
  );
}
