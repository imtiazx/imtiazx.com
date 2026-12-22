import { Loose } from "@/components/Loose";
import { duties } from "@/content/dayjob";

export function DayJob() {
  return (
    <section className="wrap section" id="day-job">
      <div className="split-head">
        <Loose text="My day job is introducing robots to paperwork." />
        <p className="lead">
          I&rsquo;m a data and AI strategy consultant at Accenture. My team builds agents for engineering,
          mostly for the automotive industry, and connects them to the systems that run it.
        </p>
      </div>
      <ul className="duties">
        {duties.map((d) => (
          <li key={d.system}>
            <h3>{d.system}</h3>
            <div>
              <p className="duty-line">{d.line}</p>
              <p>{d.body}</p>
            </div>
            <p className="duty-maker">by {d.maker}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
