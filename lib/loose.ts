// Everything on the page is loosely attached. Push it, drag it or blow it all
// apart, and each piece springs back to where the layout put it.
// Uses the CSS `translate` and `rotate` properties, so it never fights the
// scroll animations, which use `transform`.

import { bus } from "@/lib/cosmos/bus";
import { sound } from "@/lib/sound";

interface Piece {
  el: HTMLElement;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vr: number;
  /** Middle of the piece inside its heading. */
  hx: number;
  hy: number;
}

const pieces = new Map<HTMLElement, Piece>();
const awake = new Set<Piece>();
const heads = new Map<HTMLElement, Piece[]>();
let raf = 0;
let last = 0;
let chaos = 0;
let began = 0;
let held: { p: Piece; x: number; y: number } | null = null;
let onSettled: ((seconds: number) => void) | null = null;

const piece = (el: HTMLElement): Piece => {
  let p = pieces.get(el);
  if (!p) {
    p = { el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, hx: 0, hy: 0 };
    pieces.set(el, p);
  }
  return p;
};

const wake = () => {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
};

function tick(now: number) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;
  chaos = Math.max(0, chaos - dt / 3.4);
  const calm = (1 - chaos) ** 2.2;
  const k = 0.7 + 52 * calm;
  const drag = 1.4 + 6.6 * calm;
  for (const p of awake) {
    if (held?.p === p) {
      p.vx += ((held.x - p.x) * 420 - p.vx * 34) * dt;
      p.vy += ((held.y - p.y) * 420 - p.vy * 34) * dt;
    } else {
      p.vx += (-k * p.x - drag * p.vx) * dt;
      p.vy += (-k * p.y - drag * p.vy) * dt;
    }
    p.vr += (-k * p.r - drag * p.vr) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.r += p.vr * dt;
    const busy = Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.r) > 0.12 || Math.abs(p.vx) + Math.abs(p.vy) > 3;
    if (busy || chaos > 0 || held?.p === p) {
      p.el.style.translate = `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`;
      p.el.style.rotate = `${p.r.toFixed(2)}deg`;
    } else {
      p.el.style.translate = p.el.style.rotate = "";
      p.x = p.y = p.r = p.vx = p.vy = p.vr = 0;
      awake.delete(p);
    }
  }
  if (began && !awake.size) {
    onSettled?.((now - began) / 1000);
    began = 0;
  }
  raf = awake.size ? requestAnimationFrame(tick) : 0;
}

const calmly = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Blows apart whatever is on screen. Returns false if the visitor prefers stillness. */
export function mess() {
  if (calmly()) return false;
  bus.mess = 1;
  dispatchEvent(new Event("mess"));
  chaos = 1;
  began = performance.now();
  const picked = new Set<HTMLElement>();
  const list = document.querySelectorAll<HTMLElement>(
    ".ltr, main p, main a, main button, main dt, main dd, main figure, main .year, main h3, main input, .contact p, .contact a, .contact button, .nav a, .nav button, .car, .attack-out",
  );
  for (const el of list) {
    if (el.closest(".bot, [data-steady]")) continue;
    const b = el.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight || !b.width || b.width > innerWidth * 0.98) continue;
    if (el.closest(".stage-copy, .stage-finale")?.getAttribute("data-active") === "false") continue;
    // A piece inside another piece goes along for the ride.
    let up = el.parentElement;
    while (up && !picked.has(up)) up = up.parentElement;
    if (up) continue;
    picked.add(el);
    const p = piece(el);
    // Aim for a random spot on screen, so the mess fills the whole page.
    // Big blocks are heavier and barely leave home.
    const heavy = Math.min(1, 90 / Math.sqrt(b.width * b.height));
    const far = 0.18 + heavy * 0.82;
    const x = (0.04 + Math.random() * 0.92) * innerWidth - b.left - b.width / 2;
    const y = (0.04 + Math.random() * 0.92) * innerHeight - b.top - b.height / 2;
    p.vx += x * 1.7 * far;
    p.vy += y * 1.7 * far;
    p.vr += (Math.random() - 0.5) * 620 * heavy;
    awake.add(p);
  }
  sound.mess();
  wake();
  return true;
}

/** Listens to the pointer. Letters lean away from it, and can be picked up. */
export function startLoose(settled: (seconds: number) => void) {
  onSettled = settled;
  if (calmly()) return () => {};
  let was: { x: number; y: number; t: number } | null = null;
  const visible = new Set<HTMLElement>();
  const measure = (h: HTMLElement) => {
    const list = [...h.querySelectorAll<HTMLElement>(".ltr")].map(piece);
    for (const p of list) {
      p.hx = p.el.offsetLeft + p.el.offsetWidth / 2;
      p.hy = p.el.offsetTop + p.el.offsetHeight / 2;
    }
    heads.set(h, list);
    return list;
  };
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      const h = e.target as HTMLElement;
      if (e.isIntersecting) visible.add(h);
      else visible.delete(h);
    }
  });
  const find = () => {
    io.disconnect();
    visible.clear();
    heads.clear();
    for (const el of pieces.keys()) if (!el.isConnected) pieces.delete(el);
    document.querySelectorAll<HTMLElement>("[data-loose]").forEach((h) => io.observe(h));
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && !held) return;
    const dt = was ? Math.max(8, e.timeStamp - was.t) / 1000 : 0.016;
    const vx = was ? (e.clientX - was.x) / dt : 0;
    const vy = was ? (e.clientY - was.y) / dt : 0;
    was = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    if (held) {
      held.x += e.movementX;
      held.y += e.movementY;
      return;
    }
    const speed = Math.min(1600, Math.hypot(vx, vy));
    if (speed < 30) return;
    for (const h of visible) {
      if (h.parentElement?.dataset.active === "false") continue;
      const b = h.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;
      if (x < -70 || y < -70 || x > b.width + 70 || y > b.height + 70) continue;
      for (const p of heads.get(h) ?? measure(h)) {
        const dx = p.hx + p.x - x;
        const dy = p.hy + p.y - y;
        const m2 = dx * dx + dy * dy;
        if (m2 > 14000) continue;
        const g = Math.exp(-m2 / 3600);
        const m = Math.sqrt(m2) || 1;
        p.vx += (vx * 0.16 + (dx / m) * speed * 0.1) * g;
        p.vy += (vy * 0.16 + (dy / m) * speed * 0.1) * g;
        p.vr += (dx > 0 ? 1 : -1) * vy * 0.09 * g;
        awake.add(p);
      }
    }
    if (awake.size) wake();
  };
  const down = (e: PointerEvent) => {
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>(".ltr") : null;
    if (!el || e.pointerType !== "mouse" || e.button !== 0) return;
    e.preventDefault();
    const p = piece(el);
    held = { p, x: p.x, y: p.y };
    awake.add(p);
    document.documentElement.classList.add("grabbing");
    wake();
  };
  const up = () => {
    if (!held) return;
    held = null;
    document.documentElement.classList.remove("grabbing");
    sound.tap();
  };
  // When the world breaks, so does the word for it.
  const burst = () => {
    for (const h of visible) {
      if (h.tagName !== "H1") continue;
      for (const l of h.querySelectorAll<HTMLElement>('[data-word^="break"] .ltr')) {
        const p = piece(l);
        p.vx += 60 + Math.random() * 190;
        p.vy += (Math.random() - 0.5) * 420;
        p.vr += (Math.random() - 0.5) * 420;
        awake.add(p);
      }
    }
    if (awake.size) wake();
  };
  const forget = () => heads.clear();
  find();
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerdown", down);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
  addEventListener("burst", burst);
  addEventListener("resize", forget);
  document.fonts?.ready.then(forget);
  return () => {
    io.disconnect();
    removeEventListener("pointermove", move);
    removeEventListener("pointerdown", down);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    removeEventListener("burst", burst);
    removeEventListener("resize", forget);
  };
}
