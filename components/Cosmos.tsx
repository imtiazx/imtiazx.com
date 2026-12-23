"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { BEHIND, bus, places } from "@/lib/cosmos/bus";
import type { Engine } from "@/lib/cosmos/engine";
import { hasGPU } from "@/lib/gpu";
import { mess } from "@/lib/loose";
import { GALAXY, REACH } from "@/lib/formations";
import { sound } from "@/lib/sound";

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

  // Every page ends with two hands. They belong to a box in the footer, travel
  // with it, and close around the world as it scrolls into view.
  useEffect(() => {
    const el = document.querySelector(".hands");
    if (!el) return;
    let queued = 0;
    let on = false;
    const glued = (w: number) => {
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height * 0.49, scale: Math.min(b.width * (w < 900 ? 0.44 : 0.47), b.height * 0.54), pin: true };
    };
    const read = () => {
      queued = 0;
      const b = el.getBoundingClientRect();
      const k = (innerHeight * 0.66 - b.top) / (innerHeight * 0.42);
      if (k > 0 && b.bottom > 0) {
        on = true;
        bus.shape = REACH + Math.min(1, k) ** 1.4;
        bus.place = glued;
        bus.presence = 1;
        bus.grab = true;
      } else if (on) {
        on = false;
        bus.shape = GALAXY;
        bus.place = places.sky;
        bus.presence = BEHIND;
        bus.grab = false;
      }
    };
    const queue = () => (queued ||= requestAnimationFrame(read));
    read();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(queued);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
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
      document.documentElement.dataset.engine = box.querySelector("canvas")!.getContext("2d") ? "flat" : "gl";
    };
    const boot = setTimeout(start, 30);

    const free = (t: EventTarget | null) =>
      bus.grab && t instanceof Element && !t.closest("a, button, input, form, h1, h2, p, canvas, video, .panel, header");
    const onDown = (e: PointerEvent) => {
      if (!engine || e.button !== 0 || !free(e.target) || engine.distance(e.clientX, e.clientY) > 1.35) return;
      down = { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0 };
      engine.hold(true);
      engine.press(true);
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
      engine?.press(e.type === "pointercancel" ? null : false);
      if (down.moved < 6 && e.type !== "pointercancel") {
        // Break the world and the page goes with it. Break a moon and only it does.
        const broke = engine?.pulse(e.clientX, e.clientY);
        if (broke === "world") mess();
        else if (broke) sound.tap();
      }
      down = null;
      document.documentElement.classList.remove("grabbing");
    };
    // Let go after a long squeeze and the page goes too.
    const onBang = (e: Event) => {
      const power = (e as CustomEvent<number>).detail;
      bus.warp = power * 1.4;
      if (power > 1.05) mess();
    };
    addEventListener("bang", onBang);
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
      clearTimeout(boot);
      engine?.destroy();
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      removeEventListener("bang", onBang);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      theme.disconnect();
      scheme.removeEventListener("change", again);
    };
  }, []);

  return <div ref={holder} className="cosmos" />;
}
