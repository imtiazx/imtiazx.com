import type { Metadata } from "next";
import { BrandIcon, Icon } from "@/components/Icon";
import { PrintButton } from "@/components/PrintButton";
import { beyond, chapters, education, impact, skills, summary } from "@/content/career";
import { awards, standings } from "@/content/record";
import { channels, site } from "@/content/site";
import { work } from "@/content/work";

export const metadata: Metadata = {
  title: "Resume",
  description: `Resume of ${site.fullName}, ${site.role} at ${site.employer}.`,
};

const bare = (url: string) => url.replace(/^https:\/\/(www\.)?/, "");
const proof = [
  ...awards.map((a) => ({ title: a.title, from: a.detail, year: a.year, label: a.link.label, href: a.link.href })),
  ...standings.map((s) => ({
    title: `${s.place === 3 ? "3rd" : `${s.place}th`} of ${s.fieldLabel}, ${s.name}`,
    from: s.note,
    year: s.year,
    label: "Event",
    href: s.url,
  })),
].sort((a, b) => Number(b.year) - Number(a.year));

export default function Resume() {
  return (
    <main id="main" className="page">
      <div className="wrap cv">
        <header data-stop="Summary">
          <h1>{site.fullName}</h1>
          <p className="case-line">
            {site.role}, {site.employer}
          </p>
          <ul className="cv-links" aria-label="Links">
            <li className="cv-place">
              <Icon name="pin" />
              {site.location}
            </li>
            <li>
              <a href={site.url} data-url={bare(site.url)}>
                <Icon name="globe" />
                <span>imtiazx.com</span>
              </a>
            </li>
            {channels.map((c) => (
              <li key={c.id}>
                <a href={c.url} target="_blank" rel="noopener noreferrer" data-url={bare(c.url)}>
                  <BrandIcon id={c.id} />
                  <span>{c.name}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="cv-summary">{summary}</p>
          <PrintButton />
        </header>

        <dl className="cv-impact">
          {impact.map((i) => (
            <div key={i.value}>
              <dt>{i.label}</dt>
              <dd>{i.value}</dd>
            </div>
          ))}
        </dl>

        <section data-stop="Experience">
          <h2>Experience</h2>
          <div>
            <p className="cv-job">
              <strong>Accenture</strong>
              <span>Supply Chain and Engineering, formerly Industry X. September 2021 to now.</span>
            </p>
            {chapters.map((c) => (
              <article key={c.title} className="cv-item">
                <h3>{c.title}</h3>
                <p className="cv-when">{c.years}</p>
                <ul>
                  {c.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <p className="cv-tools">{c.tools}</p>
              </article>
            ))}
          </div>
        </section>

        <section data-stop="Skills">
          <h2>Skills</h2>
          <dl className="cv-skills">
            {skills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section data-stop="Projects">
          <h2>Independent projects</h2>
          <div>
            <p className="cv-note">Built on my own time to explore new technology. Not employer or client work.</p>
            {work.map((w) => (
              <article key={w.slug} className="cv-item">
                <h3>{w.name}</h3>
                <p className="cv-when">{w.status}</p>
                <p>{w.resume}</p>
                <p className="cv-tools">{w.stack.join(", ")}</p>
                <a className="cv-go" href={`/work/${w.slug}`}>
                  See the project
                </a>
              </article>
            ))}
          </div>
        </section>

        <section data-stop="Certificates">
          <h2>Certificates and competitions</h2>
          <ul className="cv-proof">
            {proof.map((p) => (
              <li key={p.title}>
                <p>
                  <strong>{p.title}</strong>
                  <span>{p.from}</span>
                </p>
                <span className="cv-year">{p.year}</span>
                <a className="cv-go" href={p.href} target="_blank" rel="noopener noreferrer" aria-label={`${p.label}: ${p.title}`}>
                  {p.label}
                  <Icon name="out" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section data-stop="Education">
          <h2>Education</h2>
          <ul className="cv-proof">
            {education.map((e) => (
              <li key={e.title}>
                <p>
                  <strong>{e.title}</strong>
                  <span>{e.place}</span>
                </p>
                <span className="cv-year">{e.year}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Research and recognition</h2>
          <div>
            {beyond.map((b) => (
              <article key={b.title} className="cv-item">
                <h3>{b.title}</h3>
                <p>{b.body}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
