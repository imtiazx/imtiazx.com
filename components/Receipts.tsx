import { Loose } from "@/components/Loose";
import { receipts } from "@/content/record";
import { Icon } from "./Icon";

export function Receipts() {
  return (
    <section className="wrap section" id="receipts" data-stop="Receipts">
      <div className="split-head">
        <Loose text="Receipts." />
      </div>
      <ul className="receipts">
        {receipts.map((r) => (
          <li key={r.title}>
            <a href={r.href} target="_blank" rel="noopener noreferrer">
              <span className="r-title">{r.title}</span>
              <span className="r-from">{r.from}</span>
              <span className="r-year">{r.year}</span>
              <span className="r-link">
                {r.label}
                <Icon name="out" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
