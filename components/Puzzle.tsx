"use client";

import { useEffect, useRef, useState } from "react";
import { LIMIT, answer, proof, agents, verdicts } from "@/content/puzzle";
import { drawBot, type Bot } from "@/lib/bot2d";
import { hasGPU } from "@/lib/gpu";
import { sound } from "@/lib/sound";
import { Loose } from "./Loose";

type Mode = { kind: "play" } | { kind: "wrong"; clash: number } | { kind: "won" } | { kind: "proof"; step: number };

/** A verdict that cannot be true if exactly the marked agents are broken. */
const findClash = (marked: number[]) =>
  verdicts.findIndex(([a, b, bad]) => !marked.includes(a) && bad !== marked.includes(b));

// Where each agent belongs, as fractions of the arena. Chosen by trying every
// arrangement and keeping the one whose lines cross least.
const WIDE = [[0.29, 0.74], [0.71, 0.2], [0.66, 0.82], [0.505, 0.5], [0.35, 0.18], [0.89, 0.54], [0.11, 0.36]];
const TALL = [[0.17, 0.5], [0.76, 0.11], [0.24, 0.13], [0.29, 0.82], [0.83, 0.5], [0.5, 0.32], [0.75, 0.82]];

const list = (ids: number[]) => {
  const n = ids.map((i) => agents[i]);
  return n.length < 2 ? (n[0] ?? "nobody") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
};

export function Puzzle() {
  const room = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  /** True when the last press turned into a drag, so it should not also count as a click. */
  const swung = useRef(false);
  const tags = useRef<(HTMLButtonElement | null)[]>([]);
  const [marked, setMarked] = useState<number[]>([]);
  const [focus, setFocus] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: "play" });
  const [tries, setTries] = useState(0);
  const [full, setFull] = useState(false);
  const view = useRef({ marked, focus, mode });
  view.current = { marked, focus, mode };

  const toggle = (i: number) => {
    if (mode.kind === "won" || mode.kind === "proof") return;
    setFocus(i);
    if (!marked.includes(i) && marked.length >= LIMIT) {
      setFull(true);
      sound.wrong();
      return;
    }
    setFull(false);
    setMode({ kind: "play" });
    sound.tap();
    setMarked(marked.includes(i) ? marked.filter((x) => x !== i) : [...marked, i].sort());
  };

  const check = () => {
    setTries(tries + 1);
    setFull(false);
    const clash = findClash(marked);
    if (clash < 0) {
      setMode({ kind: "won" });
      setFocus(null);
      sound.right();
    } else {
      setMode({ kind: "wrong", clash });
      setFocus(null);
      sound.wrong();
    }
  };
  const reveal = (step: number) => {
    setMode({ kind: "proof", step });
    setMarked(proof[step].broken);
    setFocus(null);
    setFull(false);
    sound.tap();
  };
  const reset = () => {
    setMode({ kind: "play" });
    setMarked([]);
    setFocus(null);
    setFull(false);
  };

  useEffect(() => {
    const box = room.current!;
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bots: Bot[] = agents.map(() => ({
      x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, r: 40, bad: 0, lookX: 0, lookY: 0, hop: 0, shut: false,
    }));
    let models: { draw(bots: Bot[], clock: number): void; resize(w: number, h: number): void; destroy(): void } | null = null;
    let gone = false;
    let asked = false;
    let w = 0;
    let h = 0;
    let held: { i: number; x: number; y: number; moved: number } | null = null;
    const pointer = { x: -9999, y: 0 };
    let seen = false;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let chaos = 0;
    let ink = "";
    let brand = "";
    let faint = "";
    let red = "";

    const colors = () => {
      const css = getComputedStyle(box);
      const read = (n: string) => css.getPropertyValue(n).trim();
      [ink, brand, faint, red] = [read("--ink"), read("--brand"), read("--link-good"), read("--link-clash")];
    };

    const move = (dt: number) => {
      const { marked, mode } = view.current;
      chaos = Math.max(0, chaos - dt / 3.4);
      const slack = (1 - chaos) ** 2.2;
      bots.forEach((b, i) => {
        if (held?.i === i) {
          b.vx += ((held.x - b.x) * 380 - b.vx * 30) * dt;
          b.vy += ((held.y - b.y) * 380 - b.vy * 30) * dt;
        } else {
          // A slow spring, so a thrown agent takes its time walking home.
          const k = 0.8 + 15 * slack;
          b.vx += (-(b.x - b.hx) * k - b.vx * (1.2 + 2.8 * slack)) * dt;
          b.vy += (-(b.y - b.hy) * k - b.vy * (1.2 + 2.8 * slack)) * dt;
        }
        for (let j = 0; j < i; j++) {
          const o = bots[j];
          const dx = b.x - o.x;
          const dy = b.y - o.y;
          const m = Math.hypot(dx, dy) || 1;
          const over = (b.r + o.r) * 1.08 - m;
          if (over <= 0) continue;
          const f = over * 260 * dt;
          b.vx += (dx / m) * f;
          b.vy += (dy / m) * f;
          o.vx -= (dx / m) * f;
          o.vy -= (dy / m) * f;
        }
      });
      // Opinions work like elastic: pull one agent and its friends feel it.
      for (const [p, q] of verdicts) {
        const a = bots[p];
        const b = bots[q];
        const dx = b.x - b.hx - (a.x - a.hx);
        const dy = b.y - b.hy - (a.y - a.hy);
        a.vx += dx * 2.4 * dt;
        a.vy += dy * 2.4 * dt;
        b.vx -= dx * 2.4 * dt;
        b.vy -= dy * 2.4 * dt;
      }
      bots.forEach((b, i) => {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.bad += ((marked.includes(i) ? 1 : 0) - b.bad) * (1 - Math.exp(-dt * 7));
        b.hop = mode.kind === "won" ? Math.abs(Math.sin(clock * 5 + i)) * 12 * (1 - b.bad) : 0;
        b.shut = (clock + i * 1.3) % 4.2 < 0.13;
      });
    };

    const draw = (dt: number) => {
      clock += dt;
      const { marked, focus, mode } = view.current;
      if (calm || dt === 0) {
        bots.forEach((b, i) => {
          if (calm) Object.assign(b, { x: b.hx, y: b.hy });
          b.bad = marked.includes(i) ? 1 : 0;
        });
      } else move(dt);
      bots.forEach((b, i) => {
        // They watch you when you are close, and each other when you are not.
        const talk = bots[verdicts.filter(([a]) => a === i)[Math.floor(clock / 2.4 + i * 0.6) % 2][1]];
        const close = Math.hypot(pointer.x - b.x, pointer.y - b.y) < 230;
        const at = close ? pointer : talk;
        const m = Math.max(Math.hypot(at.x - b.x, at.y - b.y), 1);
        const s = Math.min(1, m / (b.r * 2));
        const e = calm ? 1 : 1 - Math.exp(-dt * 6);
        b.lookX += (((at.x - b.x) / m) * s - b.lookX) * e;
        b.lookY += (((at.y - b.y) / m) * s - b.lookY) * e;
        const tag = tags.current[i];
        if (tag) tag.style.transform = `translate(${b.x.toFixed(1)}px, ${(b.y - b.hop).toFixed(1)}px) translate(-50%, ${-b.r}px)`;
      });
      const says = bubble.current;
      if (says && focus !== null) {
        const b = bots[focus];
        const half = says.offsetWidth / 2 + 12;
        const under = b.y - b.r * 1.5 - says.offsetHeight < 0;
        const x = Math.min(w - half, Math.max(half, b.x));
        const y = under ? b.y + b.r * 1.95 : b.y - b.r * 1.5 - says.offsetHeight;
        says.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`;
      }

      // Verdicts. A solid line vouches, a broken line accuses.
      ctx.clearRect(0, 0, w, h);
      verdicts.forEach(([p, q, bad], k) => {
        const a = bots[p];
        const b = bots[q];
        const path = mode.kind === "proof" ? proof[mode.step].path : null;
        const clash = mode.kind === "wrong" && mode.clash === k;
        const lit = clash || (path ? path.some(([m, n]) => m === p && n === q) : focus === p);
        const quiet = !lit && (focus !== null || path !== null || mode.kind === "wrong");
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        // Lines sag when agents are close and pull straight when stretched.
        const rest = Math.hypot(b.hx - a.hx, b.hy - a.hy) || 1;
        const bend = len * 0.12 * Math.min(2, (rest / len) ** 2);
        const sx = a.x + ux * a.r * 1.12;
        const sy = a.y + uy * a.r * 1.12;
        const ex = b.x - ux * b.r * 1.22;
        const ey = b.y - uy * b.r * 1.22;
        const mx = (a.x + b.x) / 2 - uy * bend;
        const my = (a.y + b.y) / 2 + ux * bend;
        ctx.globalAlpha = quiet ? 0.13 : lit ? 1 : 0.62;
        ctx.strokeStyle = ctx.fillStyle = clash ? red : bad ? brand : faint;
        ctx.lineWidth = clash ? 4 + Math.sin(clock * 9) : lit ? 3 : 1.8;
        ctx.lineCap = "round";
        ctx.setLineDash(bad ? [2, 9] : []);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
        const g = Math.atan2(ey - my, ex - mx);
        const s = lit ? 15 : 11;
        ctx.beginPath();
        ctx.moveTo(ex + Math.cos(g) * 3, ey + Math.sin(g) * 3);
        ctx.lineTo(ex - Math.cos(g - 0.45) * s, ey - Math.sin(g - 0.45) * s);
        ctx.lineTo(ex - Math.cos(g + 0.45) * s, ey - Math.sin(g + 0.45) * s);
        ctx.fill();
        if (!quiet && !calm) {
          const t = (clock * 0.32 + k * 0.37) % 1;
          const v = 1 - t;
          ctx.beginPath();
          ctx.arc(v * v * sx + 2 * v * t * mx + t * t * ex, v * v * sy + 2 * v * t * my + t * t * ey, lit ? 5 : 3.4, 0, 7);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
      if (models) models.draw(bots, clock);
      else if (asked) bots.forEach((b, i) => drawBot(ctx, b, i, clock, calm));
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.033, (now - last) / 1000);
      if (dt < 0.006) return;
      last = now;
      draw(dt);
    };
    const wake = () => {
      cancelAnimationFrame(raf);
      clearTimeout(raf);
      if (!seen || document.hidden) return;
      last = performance.now();
      if (calm) slow();
      else raf = requestAnimationFrame(frame);
    };
    // With reduced motion the scene is a still picture that updates on change.
    const slow = () => {
      draw(0);
      raf = window.setTimeout(slow, 180) as unknown as number;
    };
    const lay = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = box.clientWidth;
      h = box.clientHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const slim = w < 700;
      const side = slim ? 0 : Math.max(0, (w - 1500) / 2);
      const r = slim ? Math.min(w * 0.095, h * 0.075) : Math.min(w * 0.047, h * 0.105, 72);
      bots.forEach((b, i) => {
        const [x, y] = (slim ? TALL : WIDE)[i];
        const fresh = !b.hx;
        b.hx = side + x * (w - side * 2);
        b.hy = y * h;
        b.r = r;
        if (fresh) Object.assign(b, { x: b.hx, y: b.hy });
      });
      box.style.setProperty("--bot", `${r * 2}px`);
      models?.resize(w, h);
      draw(0);
    };
    const load = async () => {
      asked = true;
      if (!hasGPU()) return;
      try {
        const { createBots } = await import("@/lib/bots");
        if (gone) return;
        models = createBots(stage.current!, agents.length);
        models.resize(w, h);
      } catch {
        models = null;
      }
    };
    colors();
    const size = new ResizeObserver(lay);
    size.observe(box);
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        if (seen && !asked) void load();
        wake();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(box);

    const spot = (e: PointerEvent) => {
      const b = box.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const down = (e: PointerEvent) => {
      const i = tags.current.findIndex((t) => t?.contains(e.target as Node));
      if (i < 0 || calm || e.button !== 0) return;
      held = { i, ...spot(e), moved: 0 };
      swung.current = false;
    };
    const go = (e: PointerEvent) => {
      const s = spot(e);
      if (e.pointerType === "mouse") Object.assign(pointer, s);
      if (!held) return;
      held.moved += Math.hypot(s.x - held.x, s.y - held.y);
      Object.assign(held, s);
      if (held.moved > 8) swung.current = true;
    };
    const up = () => (held = null);
    const blast = () => {
      if (!seen) return;
      chaos = 1;
      for (const b of bots) {
        b.vx += (Math.random() - 0.5) * 1900;
        b.vy += (Math.random() - 0.5) * 1500;
      }
    };
    box.addEventListener("pointerdown", down);
    addEventListener("pointermove", go, { passive: true });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    addEventListener("mess", blast);
    document.addEventListener("visibilitychange", wake);
    const theme = new MutationObserver(colors);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", colors);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      clearTimeout(raf);
      models?.destroy();
      size.disconnect();
      io.disconnect();
      theme.disconnect();
      scheme.removeEventListener("change", colors);
      box.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", go);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      removeEventListener("mess", blast);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  const says = (i: number) =>
    verdicts
      .filter(([a]) => a === i)
      .map(([, b, bad]) => `${agents[b]} ${bad ? "is broken" : "works"}`)
      .join(", and ");

  let title = "Who is broken?";
  let text = "Each agent has two opinions. Tap one to mark it as broken, tap again to take it back. Or throw them around. They always come back.";
  if (mode.kind === "wrong") {
    const [a, b, bad] = verdicts[mode.clash];
    title = "That can't be it.";
    text = `You say ${agents[a]} works, so ${agents[a]} must be right. But ${agents[a]} says ${agents[b]} ${
      bad ? "is broken" : "works"
    }, and you ${marked.includes(b) ? "marked" : "didn't mark"} ${agents[b]} as broken. Both can't be true.`;
  } else if (mode.kind === "won") {
    title = tries === 1 ? "First try. Are you hiring?" : "You got it.";
    text = `${list(answer)} are broken. Gus was the most accused agent in the room, and Gus was fine. Counting complaints would have fooled you.`;
  } else if (mode.kind === "proof") {
    title = ["Here is the trick.", "One agent is safe.", "So believe her.", "And that's everyone."][mode.step];
    text = proof[mode.step].text;
  } else if (full) {
    title = "That's too many.";
    text = "At most three are broken. Let someone go first.";
  }

  return (
    <section className="puzzle" id="puzzle" data-stop="Puzzle" data-mode={mode.kind}>
      <div className="wrap">
        <div className="split-head">
          <Loose text="Seven agents. Some are lying." />
          <div className="rules">
            <p>
              Each agent has judged two others. Agents that work are always right. Broken agents say
              anything, true or false. <strong>At most three are broken.</strong>
            </p>
            <p className="key">
              <span className="vouch">says it works</span>
              <span className="accuse">says it&rsquo;s broken</span>
            </p>
          </div>
        </div>

      </div>

      <div ref={room} className="arena">
        <canvas ref={canvas} aria-hidden="true" />
        <div ref={stage} className="bots" aria-hidden="true" />
        {agents.map((name, i) => (
          <button
            key={name}
            ref={(el) => {
              tags.current[i] = el;
            }}
            type="button"
            className="bot"
            aria-pressed={marked.includes(i)}
            aria-label={`${name}. Says ${says(i)}. ${marked.includes(i) ? "Marked as broken." : "Mark as broken."}`}
            onClick={() => {
              if (!swung.current) toggle(i);
              swung.current = false;
            }}
            onPointerEnter={(e) => e.pointerType === "mouse" && mode.kind === "play" && setFocus(i)}
            onPointerLeave={(e) => e.pointerType === "mouse" && mode.kind === "play" && setFocus(null)}
            onFocus={() => mode.kind === "play" && setFocus(i)}
          >
            <span>{name}</span>
          </button>
        ))}
        <div ref={bubble} className="says" data-on={focus !== null} aria-hidden="true">
          {focus !== null &&
            verdicts
              .filter(([a]) => a === focus)
              .map(([, b, bad]) => (
                <p key={b} data-bad={bad}>
                  {agents[b]} {bad ? "is broken" : "works"}
                </p>
              ))}
        </div>
      </div>

      <div className="wrap">
        <div className="verdict-box">
          <div aria-live="polite">
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
          <div className="actions">
            {mode.kind === "proof" ? (
              <>
                {mode.step < proof.length - 1 && (
                  <button type="button" className="btn" onClick={() => reveal(mode.step + 1)}>
                    Go on
                  </button>
                )}
                <button type="button" className="btn quiet" onClick={reset}>
                  Start over
                </button>
              </>
            ) : mode.kind === "won" ? (
              <>
                <button type="button" className="btn" onClick={() => reveal(0)}>
                  Show me why
                </button>
                <button type="button" className="btn quiet" onClick={reset}>
                  Start over
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn" onClick={check} disabled={!marked.length}>
                  {marked.length ? `Accuse ${list(marked)}` : "Accuse someone"}
                </button>
                <button type="button" className="btn quiet" onClick={() => reveal(0)}>
                  I give up
                </button>
              </>
            )}
          </div>
        </div>

        <details className="why">
          <summary>Why is this on a portfolio?</summary>
          <p>
            Because this is now a real job. AI systems grade other AI systems, and some of the graders
            are broken. Counting votes fails, as Gus will tell you. You have to work out which judge
            to trust first. Three engineers, Preparata, Metze and Chien, worked out the theory for
            computers in 1967. I spend my time on the 2027 version.
          </p>
        </details>
      </div>
    </section>
  );
}
