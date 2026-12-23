import { Loose } from "@/components/Loose";
import Link from "next/link";
import { years } from "@/content/career";

/** On wide screens, scrolling down travels sideways through the years. */
export function Years() {
  return (
    <section className="years" id="years" data-stop="Years" style={{ "--n": years.length } as React.CSSProperties}>
      <div className="years-pin">
        <div className="wrap years-head">
          <Loose text="Seven years, one of them imaginary." />
          <p className="lead">
            <Link className="text-link" href="/resume">
              The sensible version is on my resume
            </Link>
          </p>
        </div>
        <ol className="years-track">
          {years.map((y) => (
            <li key={y.year} data-loading={y.loading}>
              <p className="year">{y.year}</p>
              <h3>{y.title}</h3>
              <p>{y.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
