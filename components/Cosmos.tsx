"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { greetings } from "@/content/site";
import { BEHIND, bus, hooks, places, respell } from "@/lib/cosmos/bus";
import type { Engine } from "@/lib/cosmos/engine";
import { hasGPU } from "@/lib/gpu";
import { mess } from "@/lib/loose";
import { GALAXY, WORD, setWord } from "@/lib/formations";

/**
 * The points behind every page. Loads after the text is on screen, prefers
 * three.js, and falls back to a 2D canvas when the graphics card can't help.
 * Add ?engine=2d or ?engine=gl to an address to force one while testing.
 */
export function Cosmos() {
  const holder = useRef<HTMLDivElement>(null);
  const path = usePathname();

  // Changing page kicks the galaxy.
  useEffect(() => {
    bus.warp = 1.6;
    if (path !== "/") {
      bus.shape = GALAXY;
      bus.place = places.sky;
      bus.presence = BEHIND;
      bus.grab = false;
    }
  }, [path]);

  // The contact section closes every page, and says hello in a few languages.
  useEffect(() => {
    // On phones the shape sits above the heading, so it leaves once that scrolls away.
    const slim = innerWidth < 900;
    const el = document.querySelector(slim ? "#hello h2" : "#hello");
    if (!el) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let turn = 0;
    let talk: ReturnType<typeof setInterval> | undefined;
    let was: Pick<typeof bus, "shape" | "place" | "presence"> | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          was = { shape: bus.shape, place: bus.place, presence: bus.presence };
          bus.shape = WORD;
          bus.place = places.side;
          bus.presence = 1;
          bus.grab = true;
          clearInterval(talk);
          if (!calm)
            talk = setInterval(() => {
              turn = (turn + 1) % greetings.length;
              setWord(greetings[turn]);
              respell();
            }, 3300);
        } else if (was) {
          clearInterval(talk);
          Object.assign(bus, was.shape === WORD ? { shape: GALAXY, place: places.sky, presence: BEHIND } : was);
          bus.grab = false;
          was = null;
        }
      },
      { rootMargin: slim ? "-38% 0px -5% 0px" : "-55% 0px -20% 0px" },
    );
    io.observe(el);
    return () => {
      clearInterval(talk);
      io.disconnect();
    };
  }, [path]);

  useEffect(() => {
    const box = holder.current!;
    let engine: Engine | null = null;
    let gone = false;
    let down: { x: number; y: number; t: number; moved: number } | null = null;

    const fresh = () => {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      box.replaceChildren(c);
      return c;
    };
    const start = async () => {
      if (hasGPU()) {
        try {
          const { createGL } = await import("@/lib/cosmos/gl");
          if (gone) return;
          engine = createGL(fresh());
        } catch {
          engine = null;
        }
      }
      if (!engine) {
        const { createFlat } = await import("@/lib/cosmos/flat");
        if (gone) return;
        engine = createFlat(fresh());
      }
      box.dataset.ready = "true";
      hooks.respell = () => engine?.respell();
      hooks.project = engine.project;
      document.documentElement.dataset.engine = box.querySelector("canvas")!.getContext("2d") ? "flat" : "gl";
    };
    const boot = setTimeout(start, 30);

    const free = (t: EventTarget | null) =>
      bus.grab && t instanceof Element && !t.closest("a, button, input, form, h1, h2, p, canvas, video, .panel, header");
    const onDown = (e: PointerEvent) => {
      if (!engine || e.button !== 0 || !free(e.target) || engine.distance(e.clientX, e.clientY) > 1.35) return;
      down = { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0 };
      engine.hold(true);
      document.documentElement.classList.add("grabbing");
    };
    const onMove = (e: PointerEvent) => {
      if (!engine) return;
      if (e.pointerType === "mouse") {
        engine.pointer(down ? -9999 : e.clientX, e.clientY);
        document.documentElement.classList.toggle(
          "grabbable",
          !down && free(e.target) && engine.distance(e.clientX, e.clientY) < 1.2,
        );
      }
      if (!down) return;
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      down.moved += Math.hypot(dx, dy);
      engine.hold(false);
      engine.drag(dx, e.pointerType === "touch" ? 0 : dy, (e.timeStamp - down.t) / 1000);
      down = { ...down, x: e.clientX, y: e.clientY, t: e.timeStamp };
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      engine?.hold(false);
      if (down.moved < 6) {
        engine?.pulse(e.clientX, e.clientY);
        // Break the world and the page goes with it. Both recover.
        if (bus.shape < 0.5) mess();
      }
      down = null;
      document.documentElement.classList.remove("grabbing");
    };
    const onLeave = () => engine?.pointer(-9999, 0);
    addEventListener("pointerdown", onDown);
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);
    const theme = new MutationObserver(() => engine?.recolor());
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const again = () => engine?.recolor();
    scheme.addEventListener("change", again);

    return () => {
      gone = true;
      hooks.respell = () => {};
      hooks.project = null;
      clearTimeout(boot);
      engine?.destroy();
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      theme.disconnect();
      scheme.removeEventListener("change", again);
    };
  }, []);

  return <div ref={holder} className="cosmos" />;
}
