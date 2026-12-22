"use client";

import { useEffect, useRef, useState } from "react";
import { roles, zoomOut } from "@/content/roles";
import { GALAXY } from "@/lib/formations";
import { BEHIND, bus, places } from "@/lib/cosmos/bus";
import { sound } from "@/lib/sound";
import { Icon } from "./Icon";
import { Loose } from "./Loose";
import { Terminal } from "./Terminal";

const STEPS = roles.length + 2; // the opening, one per role, then the galaxy

export function Stage() {
  const wrap = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = wrap.current!;
    let queued = 0;
    let onStage = true;
    let rearranged = false;
    let at = 0;

    const read = () => {
      queued = 0;
      const box = el.getBoundingClientRect();
      const room = el.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -box.top / room)) * (STEPS - 1);
      const i = Math.floor(p);
      // Hold each shape for a while, then change quickly between steps.
      const eased = i + Math.min(1, Math.max(0, (p - i - 0.26) / 0.48));
      const now = box.bottom > innerHeight * 0.62;
      if (now) {
        // The cubes take up two shapes, so the galaxy sits one further along.
        bus.shape = eased > 5 ? 5 + (eased - 5) * 2 : eased === 5 && rearranged ? 6 : eased;
        bus.place = eased > 5.4 ? places.wide : places.side;
        bus.presence = 1;
        bus.grab = true;
      } else if (onStage) {
        bus.shape = GALAXY;
        bus.place = places.sky;
        bus.presence = BEHIND;
        bus.grab = false;
      }
      onStage = now;
      const next = Math.round(p);
      if (next !== at) {
        at = next;
        rearranged = false;
        setActive(next);
        sound.step(next);
      }
    };
    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(read);
    };
    read();
    // On the last step the two cubes keep swapping into the other pair.
    const swap = setInterval(() => {
      if (at === 5 && onStage) {
        rearranged = !rearranged;
        read();
      }
    }, 3400);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(queued);
      clearInterval(swap);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  // Keep the current role in view on narrow screens.
  useEffect(() => {
    const list = rail.current;
    const item = list?.children[active - 1] as HTMLElement | undefined;
    if (list && item) {
      list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.clientWidth) / 2, behavior: "smooth" });
    }
  }, [active]);

  const go = (step: number) => {
    const el = wrap.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const room = el.offsetHeight - innerHeight;
    const top = step < STEPS ? el.offsetTop + (room * step) / (STEPS - 1) : el.offsetTop + el.offsetHeight;
    scrollTo({ top, behavior: calm ? "auto" : "smooth" });
  };

  return (
    <section ref={wrap} className="stage" style={{ "--steps": STEPS } as React.CSSProperties}>
      <div className="stage-pin">
        <div className="wrap stage-grid">
          <div className="stage-copy" data-active={active === 0}>
            <Loose as="h1" text="I build AI. Then I try to break it." />
            <p className="lead">
              Imtiaz here. By day I make AI agents get along with very serious engineering software.
              By night I make things like this.
            </p>
            <Terminal />
          </div>
          {roles.map((r, i) => (
            <div key={r.id} className="stage-copy" data-active={active === i + 1}>
              <Loose text={r.line} />
              <p className="lead">{r.body}</p>
              <p className="caption">{r.caption}</p>
            </div>
          ))}
        </div>
        <div className="wrap stage-finale" data-active={active === STEPS - 1}>
          <Loose text={zoomOut.line} />
          <p className="lead">{zoomOut.body}</p>
        </div>
        <div className="wrap stage-foot">
          <div ref={rail} className="rail" role="group" aria-label="What I do">
            {roles.map((r, i) => (
              <button key={r.id} type="button" aria-pressed={active === i + 1} onClick={() => go(i + 1)}>
                {r.role}
              </button>
            ))}
          </div>
          <button type="button" className="next" onClick={() => go(active + 1)}>
            <Icon name="down" />
            <span className="sr">Next</span>
          </button>
        </div>
      </div>
    </section>
  );
}
