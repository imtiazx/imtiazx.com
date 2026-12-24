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
    let open = false;
    const glued = (w: number) => {
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height * 0.49, scale: Math.min(b.width * (w < 900 ? 0.44 : 0.47), b.height * 0.54), pin: true };
    };
    const read = () => {
      queued = 0;
      const b = el.getBoundingClientRect();
      // How much of the way in. Reached early and with room to spare, because
      // phone screens change height whenever the address bar comes and goes.
      const k = (innerHeight * 0.74 - b.top) / (innerHeight * 0.32);
      if (k >= 1) open = true;
      // Once together, the hands stay together until they are nearly out of view.
      else if (k < 0.12) open = false;
      const inView = b.bottom > innerHeight * 0.08;
      if (k > 0 && inView) {
        on = true;
        bus.shape = REACH + (open ? 1 : k ** 1.4);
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
    let down: { x: number; y: number; t: number; dx: number; dy: number; touch: boolean; live: boolean; pressed: boolean } | null = null;
    let wait: ReturnType<typeof setTimeout>;
    let lost = 0;

    const fresh = () => {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      box.replaceChildren(c);
      return c;
    };
    const start = async () => {
      if (hasGPU() && lost < 2) {
        try {
          const { createGL } = await import("@/lib/cosmos/gl");
          if (gone) return;
          const c = fresh();
          // Phones take the graphics card back when memory is short, which would
          // leave an empty screen. Start again, and the second time go without it.
          c.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            if (gone || !engine) return;
            lost++;
            engine.destroy();
            engine = null;
            setTimeout(() => !gone && void start(), 250);
          });
          engine = createGL(c);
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
    const grip = () => {
      if (!down || !engine) return;
      down.pressed = true;
      engine.hold(true);
      engine.press(true);
    };
    const onDown = (e: PointerEvent) => {
      if (!engine || e.button !== 0 || !free(e.target) || engine.distance(e.clientX, e.clientY) > 1.35) return;
      const touch = e.pointerType === "touch";
      down = { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, dy: 0, touch, live: !touch, pressed: false };
      // A finger landing here is usually about to scroll, so give it a moment first.
      if (touch) wait = setTimeout(grip, 170);
      else {
        grip();
        document.documentElement.classList.add("grabbing");
      }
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
      const dt = (e.timeStamp - down.t) / 1000;
      Object.assign(down, { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: down.dx + dx, dy: down.dy + dy });
      if (!down.live) {
        // Only a clearly sideways swipe turns a shape. Scrolling never does.
        if (Math.hypot(down.dx, down.dy) < 12) return;
        clearTimeout(wait);
        if (Math.abs(down.dx) < Math.abs(down.dy) * 1.5) return;
        down.live = true;
      }
      engine.hold(false);
      if (bus.shape >= REACH) {
        // Turning the hands is not squeezing them.
        if (Math.hypot(down.dx, down.dy) > 24) engine.press(null);
        // A finger also plays the strings on its way, like a mouse does.
        if (down.touch) engine.pointer(e.clientX, e.clientY);
      }
      engine.drag(dx, down.touch ? 0 : dy, dt);
    };
    const onUp = (e: PointerEvent) => {
      clearTimeout(wait);
      if (!down) return;
      const cancelled = e.type === "pointercancel";
      const tap = !cancelled && Math.hypot(down.dx, down.dy) < (down.touch ? 12 : 6);
      if (tap && !down.pressed) grip();
      engine?.hold(false);
      engine?.press(cancelled || (down.touch && !tap && !down.pressed) ? null : false);
      if (down.touch) engine?.pointer(-9999, 0);
      if (tap) {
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
      clearTimeout(wait);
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
