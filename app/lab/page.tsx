import { Loose } from "@/components/Loose";
import type { Metadata } from "next";
import { Picture } from "@/components/Picture";
import { experiments } from "@/content/lab";

export const metadata: Metadata = {
  title: "Lab",
  description: "Old experiments and early AI art from Imtiaz.",
};

export default function Lab() {
  return (
    <main id="main" className="page">
      <header className="wrap case-head">
        <Loose as="h1" text="Lab" />
        <p className="lead">Old experiments, early AI art and one thing I&rsquo;m not telling you about yet.</p>
      </header>
      <div className="wrap lab">
        {experiments.map((e) => (
          <article key={e.id} id={e.id} data-media={e.media?.kind ?? "none"}>
            <div className="lab-copy">
              <h2>{e.title}</h2>
              <p className="when">{e.when}</p>
              {e.body.map((b) => (
                <p key={b}>{b}</p>
              ))}
              {e.note && <p className="lab-note">{e.note}</p>}
            </div>
            {e.media?.kind === "image" && <Picture {...e.media} sizes="(min-width: 900px) 55vw, 92vw" />}
            {e.media?.kind === "video" && (
              <video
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
    </main>
  );
}
