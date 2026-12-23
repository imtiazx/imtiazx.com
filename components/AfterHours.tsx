import { Loose } from "@/components/Loose";
import type { ReactNode } from "react";
import { getCase } from "@/content/work";
import { AttackReplay } from "./AttackReplay";
import { GlideLink } from "./GlideLink";
import { Hypercar } from "./Hypercar";
import { PanelStack } from "./PanelStack";
import { RagScopeShots } from "./Shots";

function Panel({ slug, children, note }: { slug: string; children: ReactNode; note?: string }) {
  const c = getCase(slug)!;
  return (
    <article className={`panel panel-${slug}`} data-glide-scope>
      <div className="panel-in">
        <div className="panel-copy">
          <p className="status">{c.status}</p>
          <h3 data-glide>{c.name}</h3>
          <p className="panel-head">{c.headline}</p>
          <p>{c.summary}</p>
          <div className="actions">
            <GlideLink className="btn" href={`/work/${c.slug}`}>
              See how {c.name} works
            </GlideLink>
            {c.links[0] && (
              <a className="btn quiet" href={c.links[0].href} target="_blank" rel="noopener noreferrer">
                {c.links[0].label}
              </a>
            )}
          </div>
        </div>
        <div className="panel-show">
          {children}
          {note && <p className="caption">{note}</p>}
        </div>
      </div>
    </article>
  );
}

export function AfterHours() {
  return (
    <section className="section" id="builds" data-stop="Builds">
      <div className="wrap split-head">
        <Loose text="Then I go home and build more." />
        <p className="lead">
          These are hobbies. I made them on my own time to play with new technology. None of them
          belongs to my employer or a client.
        </p>
      </div>
      <PanelStack>
        <Panel slug="torquelens" note="Still being built. The car, the brand and the faults are all made up.">
          <Hypercar />
        </Panel>
        <Panel slug="accenova" note="Replays results recorded by the project's own attack suite on 18 December 2026.">
          <AttackReplay />
        </Panel>
        <Panel slug="ragscope">
          <RagScopeShots />
        </Panel>
      </PanelStack>
    </section>
  );
}
