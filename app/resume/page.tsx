import type { Metadata } from "next";
import { PrintButton } from "@/components/PrintButton";
import { chapters, education, skills, summary } from "@/content/career";
import { awards, standings } from "@/content/record";
import { channels, site } from "@/content/site";
import { work } from "@/content/work";

export const metadata: Metadata = {
  title: "Resume",
  description: `Resume of ${site.fullName}, ${site.role} at ${site.employer}.`,
};

export default function Resume() {
  return (
    <main id="main" className="page">
      <div className="wrap cv">
        <header>
          <h1>{site.fullName}</h1>
          <p className="case-line">
            {site.role}, {site.employer}
          </p>
          <p className="cv-links">
            <span>{site.location}</span>
            <a href={site.url}>imtiazx.com</a>
            {channels
              .filter((c) => c.id !== "twitter")
              .map((c) => (
                <a key={c.id} href={c.url} target="_blank" rel="noopener noreferrer">
                  {c.url.replace(/^https:\/\/(www\.)?/, "")}
                </a>
              ))}
          </p>
          <div className="actions">
            <PrintButton />
          </div>
        </header>

        <section>
          <h2>Summary</h2>
          <p>{summary}</p>
        </section>

        <section>
          <h2>Experience</h2>
          <div>
            <p className="cv-job">
              <strong>Accenture</strong>, Supply Chain and Engineering (formerly Industry X)
              <span>September 2021 to now</span>
            </p>
            {chapters.map((c) => (
              <div key={c.years} className="cv-item">
                <h3>
                  {c.title} <span>{c.years}</span>
                </h3>
                <ul>
                  {c.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2>Personal projects</h2>
          <div>
            <p className="cv-note">Built on my own time to explore new technology. Not employer or client work.</p>
            {work.map((w) => (
              <div key={w.slug} className="cv-item">
                <h3>
                  {w.name} <span>{w.status}</span>
                </h3>
                <p>
                  {w.summary}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2>Skills</h2>
          <dl>
            {skills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2>Certificates and competitions</h2>
          <div>
            {awards.map((a) => (
              <p key={a.title} className="cv-row">
                <a href={a.link.href} target="_blank" rel="noopener noreferrer">
                  {a.title}
                </a>
                <span>{a.year}</span>
              </p>
            ))}
            {standings.map((s) => (
              <p key={s.id} className="cv-row">
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.place === 3 ? "3rd" : `${s.place}th`} of {s.fieldLabel}, {s.name}
                </a>
                <span>{s.year}</span>
              </p>
            ))}
          </div>
        </section>

        <section>
          <h2>Education</h2>
          <div>
            {education.map((e) => (
              <p key={e.title} className="cv-row">
                <span>
                  <strong>{e.title}</strong>, {e.place}
                </span>
                <span>{e.year}</span>
              </p>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
