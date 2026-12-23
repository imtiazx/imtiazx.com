import { Loose } from "@/components/Loose";
import { duties } from "@/content/dayjob";

export function DayJob() {
  return (
    <section className="wrap section" id="day-job" data-stop="Work">
      <div className="split-head">
        <Loose text="My day job is introducing agents to engineers." />
        <p className="lead">
          I&rsquo;m a data and AI strategy consultant at Accenture. My team builds a multi-agent
          system for engineering, mostly automotive, and connects it to the platforms engineers
          already work in.
        </p>
      </div>
      <ul className="duties">
        {duties.map((d) => (
          <li key={d.system}>
            <div className="duty-name">
              <h3>{d.system}</h3>
              {d.maker !== d.system && <p>by {d.maker}</p>}
            </div>
            <div>
              <p className="duty-line">{d.line}</p>
              <p>{d.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
