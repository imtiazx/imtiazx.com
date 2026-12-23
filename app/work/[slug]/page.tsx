import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GlideLink } from "@/components/GlideLink";
import { Picture } from "@/components/Picture";
import { FilmCut } from "@/components/FilmCut";
import { Loop } from "@/components/Loop";
import { getFilm } from "@/content/films";
import { Hypercar } from "@/components/Hypercar";
import { NextStop } from "@/components/NextStop";
import { getCase, tour, work } from "@/content/work";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => work.map((w) => ({ slug: w.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCase((await params).slug);
  if (!c) return {};
  return { title: c.name, description: c.summary, openGraph: { title: c.headline, description: c.summary } };
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const c = getCase(slug);
  if (!c) notFound();
  const order = tour.map((id) => work.find((w) => w.slug === id)!);
  const next = order[tour.indexOf(slug) + 1];

  return (
    <main id="main" className="page">
      <header className="wrap case-head" data-stop={c.name}>
        <h1 key={c.slug} data-glide-target style={{ viewTransitionName: "glide" }}>{c.name}</h1>
        <p className="case-line">{c.headline}</p>
        <p className="lead">{c.summary}</p>
        <p className="hobby">
          <strong>{c.status}.</strong> {c.context}, {c.year}. A hobby project, not work for my employer or a client.
        </p>
        {c.links.length > 0 && (
          <div className="actions">
            {c.links.map((l, i) => (
              <a key={l.href} className={i ? "btn quiet" : "btn"} href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
            ))}
          </div>
        )}
      </header>

      <div className="wrap">
        {slug === "torquelens" ? (
          <div className="case-car">
            <Hypercar />
          </div>
        ) : (
          <figure className="case-figure">
            <Picture {...c.figures[0]} />
            <figcaption className="caption">{c.figures[0].caption}</figcaption>
          </figure>
        )}
      </div>

      {getFilm(slug) && (
        <div className="wrap" id="film">
          <FilmCut id={slug} />
        </div>
      )}

      <dl className="wrap case-facts">
        {c.facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="wrap case-body">
        {c.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            <div>
              {s.body.map((b) => (
                <p key={b}>{b}</p>
              ))}
              {s.list &&
                (s.heading.startsWith("How") ? (
                  <ol>{s.list.map((x) => <li key={x}>{x}</li>)}</ol>
                ) : (
                  <ul>{s.list.map((x) => <li key={x}>{x}</li>)}</ul>
                ))}
            </div>
          </section>
        ))}
        <section>
          <h2>What it is not</h2>
          <div>
            <p>{c.limits}</p>
          </div>
        </section>
        <section>
          <h2>Built with</h2>
          <div>
            <p>{c.stack.join(", ")}</p>
          </div>
        </section>
      </div>

      {c.figures.length > 1 && (
        <div className="wrap case-gallery">
          {c.figures.slice(slug === "torquelens" ? 0 : 1).map((f) => (
            <figure key={f.src} className="case-figure">
              {f.loop ? <Loop {...f.loop} alt={f.alt} /> : <Picture {...f} sizes="(min-width: 900px) 46vw, 92vw" />}
              <figcaption className="caption">{f.caption}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {next ? (
        <NextStop href={`/work/${next.slug}`} name={next.name} line={next.headline} />
      ) : (
        <NextStop href="/lab" name="Lab" line="Films, research and some very early AI art." />
      )}
    </main>
  );
}
