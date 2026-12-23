"use client";

import { useEffect, useRef, useState } from "react";
import { roles, zoomOut } from "@/content/roles";
import { GALAXY } from "@/lib/formations";
import { BEHIND, bus, hooks, places } from "@/lib/cosmos/bus";
import { sound } from "@/lib/sound";
import { Icon } from "./Icon";
import { Loose } from "./Loose";

// Where each role sits on the world before it joins the rail.
const PINS = [
  [-0.72, -0.86, -0.5],
  [0.95, -0.62, -0.42],
  [-0.98, 0.42, 0.62],
  [0.3, 1.12, -0.5],
  [0.8, 0.3, 0.92],
];
const smooth = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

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
    let along = 0;
    let raf = 0;

    // Labels orbit the world, fly into a rail while you scroll, and leave with the galaxy.
    const tags = [...rail.current!.children] as HTMLElement[];
    let sizes: number[] = [];
    let left = 0;
    const measure = () => {
      sizes = tags.map((t) => t.offsetWidth);
      left = rail.current!.parentElement!.querySelector(".stage-grid")!.getBoundingClientRect().left;
      left += parseFloat(getComputedStyle(rail.current!.parentElement!.querySelector(".stage-grid")!).paddingLeft);
    };
    const pins = () => {
      raf = onStage ? requestAnimationFrame(pins) : 0;
      const w = innerWidth;
      const h = innerHeight;
      const wide = w >= 1100;
      const join = smooth((along - 0.2) / 0.6);
      const part = smooth((along - 5.25) / 0.45);
      let row = 0;
      const total = sizes.reduce((a, b) => a + b, 0);
      const gap = Math.max(0, (Math.min(w - 24, 560) - total) / 4);
      tags.forEach((tag, i) => {
        const slot = wide ? [left - 14, h / 2 + (i - 2) * 50 + 14] : [(w >= 900 ? left - 14 : 10) + row, h - 104];
        row += sizes[i] + gap;
        const spot = hooks.project?.(PINS[i][0], PINS[i][1], PINS[i][2]);
        const d = spot?.[2] ?? 1;
        const x0 = spot ? Math.min(w - sizes[i] - 14, spot[0] - 20) : slot[0];
        const y0 = spot ? Math.max(92, spot[1]) : slot[1];
        // Arrive one after another.
        const t = smooth(join * 1.5 - i * 0.125);
        const x = x0 + (slot[0] - x0) * t + part * (w / 2 - slot[0]) * 0.35;
        const y = y0 + (slot[1] - y0) * t - part * 40;
        tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`;
        const out = spot ? smooth((d - 0.8) / 0.22) * 0.85 + 0.15 : 0;
        // Dim on the way over, so nothing crosses the headline at full strength.
        const shown = (out + (1 - out) * t) * (1 - part) * (1 - Math.sin(t * Math.PI) ** 0.6 * 0.94);
        tag.style.opacity = shown.toFixed(3);
        tag.style.visibility = shown < 0.02 ? "hidden" : "visible";
        tag.style.setProperty("--pin", (1 - t).toFixed(3));
      });
    };
    measure();
    document.fonts?.ready.then(measure);

    const read = () => {
      queued = 0;
      const box = el.getBoundingClientRect();
      const room = el.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -box.top / room)) * (STEPS - 1);
      along = p;
      const i = Math.floor(p);
      // Hold each shape for a while, then change quickly between steps.
      const eased = i + Math.min(1, Math.max(0, (p - i - 0.26) / 0.48));
      const now = box.bottom > innerHeight * 0.62;
      if (now) {
        // The cubes take up two shapes, so the galaxy sits one further along.
        bus.shape = eased > 5 ? 5 + (eased - 5) * 2 : eased === 5 && rearranged ? 6 : eased;
        bus.place = eased > 5.4 ? places.wide : eased < 0.5 ? places.hero : places.side;
        bus.presence = 1;
        bus.grab = true;
      } else if (onStage) {
        bus.shape = GALAXY;
        bus.place = places.sky;
        bus.presence = BEHIND;
        bus.grab = false;
      }
      onStage = now;
      if (now && !raf) raf = requestAnimationFrame(pins);
      const next = Math.round(p);
      if (next !== at) {
        at = next;
        rearranged = false;
        setActive(next);
        sound.step(next);
      }
    };
    const onSize = () => {
      measure();
      onScroll();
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
    addEventListener("resize", onSize);
    return () => {
      cancelAnimationFrame(queued);
      cancelAnimationFrame(raf);
      clearInterval(swap);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onSize);
    };
  }, []);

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
              Imtiaz here. By day I build multi-agent systems for engineers. By night I make things
              like this.
            </p>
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
        <div ref={rail} className="rail" role="group" aria-label="What I do">
          {roles.map((r, i) => (
            <button key={r.id} type="button" aria-pressed={active === i + 1} onClick={() => go(i + 1)}>
              {r.role}
            </button>
          ))}
        </div>
        <div className="wrap stage-foot">
          <button type="button" className="next" onClick={() => go(active + 1)}>
            <Icon name="down" />
            <span className="sr">Next</span>
          </button>
        </div>
      </div>
    </section>
  );
}
