// The same show on a plain 2D canvas, for devices without usable WebGL.
// It draws 1,729 points, which is one of the better numbers.

import { BODIES, bodies, createSatellites } from "@/lib/bodies";
import { loadBrain } from "@/lib/brain";
import { ACTS, MIND, act, forget } from "@/lib/acts";
import { BRAIN, CARRIED, HOLD, LAST, REACH, WORLD, build, rng, sequence, solid, type Formation } from "@/lib/formations";
import { ORB, loadHands } from "@/lib/hands";
import { createStory } from "@/lib/story";
import { createCycle, flown } from "@/lib/world";
import { bus } from "./bus";
import { createRoute, swing } from "./route";
import type { Engine } from "./engine";

const N = 1729;

/** One coordinate of a point on its way along its path. */
const along = (f: Formation, q: number, t: number) => {
  const v = f.flow[q];
  const p = f.base[q] + v * t;
  return f.bow && v ? p - (f.base[q] + v * 0.5) * f.bow * 4 * t * (1 - t) : p;
};

export function createFlat(canvas: HTMLCanvasElement): Engine {
  const ctx = canvas.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  bus.points = N;
  const cache = new Map<string, Formation>();
  const get = (i: number) => {
    const id = sequence[Math.min(i, sequence.length - 1)];
    if (!cache.has(id)) cache.set(id, build(id, N));
    return cache.get(id)!;
  };
  const r = rng(99);
  const rand = Float32Array.from({ length: N * 4 }, r);
  const starField = Float32Array.from({ length: 120 * 3 }, r);
  const push = new Float32Array(N * 4);
  const out = new Float32Array(N * 3);
  let ink = "";
  let brand = "";
  let faint = "";
  let w = 1;
  let h = 1;
  let dpr = 1;
  const spot = { x: 0, y: 0, scale: 1 };
  let yaw = 0;
  let pitch = 0;
  let spinX = 0;
  let spinY = 0;
  let twist = 0;
  let twistV = 0;
  let held = false;
  let idle = 9;
  let aim = 0;
  const route = createRoute();
  let chaos = 0;
  let drift = 0;
  const moons = createSatellites();
  const wire = bodies().edges;
  let pin = 4;
  let wasNear = -1;
  let fresh = 0;
  let here = 0;
  let wasX = -9999;
  let vx = 0;
  const cycle = createCycle();
  const story = createStory();
  let eye = { angle: 0, cp: 1, sp: 0 };
  let gone = false;
  let handy = false;
  let asking = false;
  const fetchHands = () => {
    if (asking || handy) return;
    asking = true;
    void loadHands().then((m) => {
      if (gone) return;
      if (!m) return void setTimeout(() => (asking = false), 1500);
      handy = true;
      for (let i = REACH; i < HOLD + ACTS; i++) cache.delete(sequence[i]);
    });
  };
  const later = setTimeout(() => {
    void loadBrain().then((m) => {
      if (!m || gone) return;
      forget(MIND);
      story.retie();
      cache.delete(sequence[BRAIN]);
      cache.delete(sequence[HOLD + MIND]);
    });
    fetchHands();
  }, 1200);
  let presence = 0;
  let intro = still ? 1 : 0;
  let clock = 0;
  let raf = 0;
  let last = 0;
  let px = -9999;
  let py = 0;

  const colors = () => {
    const css = getComputedStyle(document.documentElement);
    ink = css.getPropertyValue("--ink").trim();
    brand = css.getPropertyValue("--brand").trim();
    faint = css.getPropertyValue("--faint").trim();
  };
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(1.25, devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    Object.assign(spot, bus.place(w, h));
  };

  /** From the shape's own axes to the screen's. */
  const face = (x: number, y: number, z: number): [number, number, number] => {
    const c = Math.cos(eye.angle);
    const s = Math.sin(eye.angle);
    const z0 = z * c - x * s;
    return [x * c + z * s, y * eye.cp - z0 * eye.sp, z0 * eye.cp + y * eye.sp];
  };
  const burstAt = (x: number, y: number, z: number) => flown(cycle.burst, cycle.hit, ...face(x, y, z));

  const draw = (dt: number) => {
    const ease = (k: number) => (still ? 1 : 1 - Math.exp(-dt * k));
    clock += dt;
    intro = Math.min(1, intro + dt / 2);
    const way = route.step(dt, still, LAST);
    if (bus.shape >= REACH) fetchHands();
    const together = way.a === REACH && way.b === HOLD && way.mix > 0.99;
    // The route only knows "together". Which act that is, the story decides.
    const a = together ? HOLD + story.a : way.a;
    const b = together ? HOLD + story.b : way.b === HOLD ? HOLD + story.a : way.b;
    const mix = together ? story.mix : way.mix;
    const goal = bus.place(w, h);
    spot.x += (goal.x - spot.x) * ease(4);
    pin = goal.pin ? Math.min(60, pin + dt * 40) : 4;
    spot.y += (goal.y - spot.y) * ease(pin);
    spot.scale += (goal.scale - spot.scale) * ease(4);
    presence += (bus.presence - presence) * ease(5);
    const near = route.near();
    if (bus.mess && !still) {
      bus.mess = 0;
      chaos = 1;
      for (let i = 0; i < N; i++) {
        const g = rand[i * 4 + 1] * 6.2832;
        const f = 9 + 34 * rand[i * 4 + 3] ** 2;
        push[i * 4 + 2] += Math.cos(g) * f;
        push[i * 4 + 3] += Math.sin(g) * f;
      }
    }
    chaos = Math.max(0, chaos - dt / 3.4);
    const pull = 46 * (1 - chaos) ** 2.2;
    const slip = 0.88 + chaos * 0.09;
    // Every new shape starts out facing the visitor, however the last one was left.
    if (near !== wasNear) {
      wasNear = near;
      fresh = 0.9;
      here = 0;
    }
    fresh -= dt;
    here += dt;
    const front = fresh > 0;
    // A flick sends the hands round for a while. How fast is up to the flick.
    const glide = front ? 9 : near >= REACH ? 0.9 : 1.7;
    if (!held) {
      idle += dt;
      spinX *= Math.exp(-dt * glide);
      spinY *= Math.exp(-dt * glide);
      if (front || idle > 0.9) {
        // Take the short way round after a full spin.
        yaw -= Math.round(yaw / 6.28319) * 6.28319;
        const k = ease(front ? 7 : near === WORLD || near >= REACH ? 0.55 : 1.9);
        yaw -= yaw * k;
        pitch -= pitch * k;
      }
    }
    yaw += spinX * dt;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + spinY * dt));
    twistV = (twistV + (spinX * 0.16 - twist) * 90 * dt) * Math.exp(-dt * 5);
    twist += twistV * dt;

    const A = get(a);
    const B = get(b);
    const enter = 1 - (1 - intro) ** 4;
    const loose = solid(near) ? 1 : 0.32;
    let to = near === WORLD ? clock * 0.13 : near === 7 ? Math.sin(clock * 0.09) * 0.55 : swing(near, here);
    to += Math.round((drift - to) / 6.28319) * 6.28319;
    drift += (to - drift) * (intro < 1 ? 1 : ease(near === WORLD || near === 7 ? 3 : 9));
    const angle = -yaw + (still ? (solid(near) ? 0.35 : 0) : drift + aim * 0.35 * loose);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const time = clock * 0.14;
    eye = { angle, cp, sp };
    if (!still) cycle.step(dt, near === WORLD && route.rest() > 0.9 && presence > 0.6);
    const wa = a === WORLD && cycle.burst > 0;
    const project = (x: number, y: number, z: number) => {
      const p = face(x, y, z);
      const d = 1 / (1 + p[2] * 0.3);
      return [spot.x + p[0] * spot.scale * d, spot.y + p[1] * spot.scale * d, d];
    };
    if (near >= REACH) story.step(dt, together && presence > 0.5, { project, px, py, vx, vy: 0, still });
    const M = story.at;
    const fling = story.fling * story.power;
    vx += ((px > -999 && wasX > -999 ? (px - wasX) / Math.max(dt, 0.008) : 0) - vx) * 0.4;
    wasX = px;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = brand;
    for (let i = 0; i < 120; i++) {
      const z = 0.2 + starField[i * 3 + 2] * 0.8;
      const y = (((starField[i * 3 + 1] - scrollY * z * 0.00035) % 1) + 1) % 1;
      ctx.globalAlpha = 0.35 * z;
      ctx.fillRect(starField[i * 3] * w, y * h, 1.6, 1.6);
    }

    for (let i = 0; i < N; i++) {
      const j = i * 3;
      const t = Math.min(1, Math.max(0, (mix - rand[i * 4] * 0.4) / 0.6));
      const e = t * t * (3 - 2 * t);
      const arc = Math.sin(e * 3.14159) * 1.1;
      const fa = (A.phase[i] + time) % 1;
      const fb = (B.phase[i] + time) % 1;
      const ax = along(A, j, fa);
      const ay = along(A, j + 1, fa);
      const az = along(A, j + 2, fa);
      const bx = along(B, j, fb);
      const by = along(B, j + 1, fb);
      const bz = along(B, j + 2, fb);
      const carried = A.tone[i] >= CARRIED && B.tone[i] >= CARRIED;
      // Dots that are already home don't scatter on the way.
      const busy = arc * Math.min(1, Math.hypot(ax - bx, ay - by, az - bz) * 5) * (carried ? 0.34 : 1);
      let x = ax + (bx - ax) * e + (rand[i * 4 + 1] - 0.5) * busy;
      let y = ay + (by - ay) * e + (rand[i * 4 + 2] - 0.5) * busy;
      let z = az + (bz - az) * e + (rand[i * 4 + 3] - 0.5) * busy;
      if (carried) {
        const [u, v, q] = [x, y, z];
        const f = (n: number) => ((rand[i * 4 + n] - 0.5) * 2.6) ** 3 * fling * 0.6;
        x = M[0] * u + M[4] * v + M[8] * q + M[12] + f(1);
        y = M[1] * u + M[5] * v + M[9] * q + M[13] + f(2);
        z = M[2] * u + M[6] * v + M[10] * q + M[14] + f(3);
      }
      if (wa) {
        const l = Math.hypot(x, y, z);
        if (l > 0.93 && l < 1.09) {
          const o = 1 + burstAt(x / l, y / l, z / l) * (0.16 + rand[i * 4 + 1] * 0.62) * 0.62;
          x *= o;
          y *= o;
          z *= o;
        }
      }
      if (enter < 1) {
        x += ((rand[i * 4 + 1] - 0.5) * 6 - x) * (1 - enter);
        y += ((rand[i * 4 + 2] - 0.5) * 6 - y) * (1 - enter);
        z += ((rand[i * 4 + 3] - 0.5) * 3 - z) * (1 - enter);
      }
      const g = angle - twist * y;
      const cos = Math.cos(g);
      const sin = Math.sin(g);
      const rx = x * cos + z * sin;
      const rz0 = z * cos - x * sin;
      const ry = y * cp - rz0 * sp;
      const rz = rz0 * cp + y * sp;
      const d = 1 / Math.max(0.4, 1 + rz * 0.3);
      const k = i * 4;
      const sx = spot.x + rx * spot.scale * d;
      const sy = spot.y + ry * spot.scale * d;
      const dx = sx + push[k] - px;
      const dy = sy + push[k + 1] - py;
      const m = dx * dx + dy * dy;
      if (m < 8100 && m > 0.01 && (near < REACH || story.squeeze < 0.2)) {
        const q = Math.sqrt(m);
        const f = ((1 - q / 90) * 150 * dt) / q;
        push[k + 2] += dx * f;
        push[k + 3] += dy * f;
      }
      push[k + 2] = (push[k + 2] - push[k] * pull * dt) * slip;
      push[k + 3] = (push[k + 3] - push[k + 1] * pull * dt) * slip;
      push[k] += push[k + 2] * dt * 60;
      push[k + 1] += push[k + 3] * dt * 60;
      out[j] = sx + push[k];
      out[j + 1] = sy + push[k + 1];
      out[j + 2] = d;
    }

    const { lines } = get(near);
    const part = (way.a >= REACH ? 1 : route.rest()) * presence * intro;
    if (lines.length && part > 0.02) {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const at2 = (q: number): [number, number] => {
        const [x, y, z] = [lines[q], lines[q + 1], lines[q + 2]];
        const rx = x * cos + z * sin;
        const z0 = z * cos - x * sin;
        const ry = y * cp - z0 * sp;
        const d = 1 / (1 + (z0 * cp + y * sp) * 0.3);
        return [spot.x + rx * spot.scale * d, spot.y + ry * spot.scale * d];
      };
      ctx.globalAlpha =
        part * (near === 3 ? 0.25 : near === BRAIN ? 0.34 : near === WORLD ? 0.3 * (1 - cycle.burst) : near >= REACH ? 0.4 : 0.5);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let q = 0; q < lines.length; q += 6) {
        // Only the near side of the brain, or it turns into a tangle.
        if (near === BRAIN && lines[q + 2] * cos - lines[q] * sin > 0.05) continue;
        ctx.moveTo(...at2(q));
        ctx.lineTo(...at2(q + 3));
      }
      ctx.stroke();
    }

    const tone = mix > 0.5 ? B.tone : A.tone;
    const dot = Math.max(1.8, Math.min(near === 7 ? 2.4 : 3.6, spot.scale / 82));
    for (const kind of [3, 2, 0, 1]) {
      ctx.fillStyle = kind === 1 ? brand : kind === 2 ? faint : ink;
      ctx.globalAlpha = presence * (kind === 3 ? 0.26 : 1);
      for (let i = 0; i < N; i++) {
        if ((tone[i] & 7) !== kind) continue;
        const s = dot * out[i * 3 + 2];
        ctx.fillRect(out[i * 3] - s / 2, out[i * 3 + 1] - s / 2, s, s);
      }
    }
    if (near >= REACH && part > 0.02) drawHeld(project, part, together);
    if (near === WORLD && part > 0.02) drawMoons(dt, part);
    ctx.globalAlpha = 1;
  };

  /** The wires of the current act, and the ten strings it hangs from. */
  const drawHeld = (project: (x: number, y: number, z: number) => number[], part: number, together: boolean) => {
    const M = story.at;
    ctx.lineWidth = 1.1;
    for (const [i, share] of [
      [story.a, 1 - story.mix],
      [story.b, story.a === story.b ? 0 : story.mix],
    ]) {
      if (share < 0.02) continue;
      // The mind borrows its folds from the big brain further up the page.
      const wires = i === MIND ? [get(BRAIN).lines] : act(i).edges;
      wires.forEach((e: ArrayLike<number>, tone: number) => {
        ctx.strokeStyle = tone ? brand : ink;
        ctx.globalAlpha = part * share * (i === MIND ? 0.3 : tone ? 0.75 : 0.42) * (1 - Math.min(1, story.fling * 1.2));
        ctx.beginPath();
        for (let q = 0; q < e.length; q += 3) {
          const [x, y, z] = [ORB.x + e[q] * ORB.r, ORB.y + e[q + 1] * ORB.r, ORB.z + e[q + 2] * ORB.r];
          const [sx, sy] = project(
            M[0] * x + M[4] * y + M[8] * z + M[12],
            M[1] * x + M[5] * y + M[9] * z + M[13],
            M[2] * x + M[6] * y + M[10] * z + M[14],
          );
          if (q % 6) ctx.lineTo(sx, sy);
          else ctx.moveTo(sx, sy);
        }
        ctx.stroke();
      });
    }
    if (!together) return;
    const s = story.strings;
    ctx.lineWidth = 1;
    for (let q = 0; q < s.length; q += 6) {
      const glow = (s[q + 2] + s[q + 5]) / 2;
      ctx.strokeStyle = glow > 0.35 ? brand : ink;
      ctx.globalAlpha = part * (0.4 + glow * 0.6);
      ctx.beginPath();
      ctx.moveTo(s[q], s[q + 1]);
      ctx.lineTo(s[q + 3], s[q + 4]);
      ctx.stroke();
    }
  };

  const drawMoons = (dt: number, part: number) => {
    moons.step(dt, { face, x: spot.x, y: spot.y, scale: spot.scale, px, py, vx, vy: 0, burst: cycle.burst, still });
    const { spot: at, turn, gone: apart } = moons;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < BODIES; i++) {
      const [x, y, z, size] = at.subarray(i * 4, i * 4 + 4);
      ctx.globalAlpha = part * (z < 0 ? 0.95 : 0.4) * (1 - apart[i] * 0.4);
      for (const [tone, e] of wire[i].entries()) {
        ctx.strokeStyle = tone ? brand : ink;
        ctx.beginPath();
        for (let q = 0; q < e.length; q += 6) {
          // Each line leaves in its own direction when the body breaks.
          const g = ((q * 0.618) % 1) * 6.2832;
          const f = apart[i] * (0.3 + ((q * 0.37) % 1));
          for (let v = 0; v < 6; v += 3) {
            const [a, b, c] = [e[q + v] + Math.cos(g) * f, e[q + v + 1] + Math.sin(g) * f, e[q + v + 2]];
            const m = i * 9;
            const vz = z + (turn[m + 2] * a + turn[m + 5] * b + turn[m + 8] * c) * size;
            const d = 1 / (1 + vz * 0.3);
            const sx = spot.x + (x + (turn[m] * a + turn[m + 3] * b + turn[m + 6] * c) * size) * spot.scale * d;
            const sy = spot.y + (y + (turn[m + 1] * a + turn[m + 4] * b + turn[m + 7] * c) * size) * spot.scale * d;
            if (v) ctx.lineTo(sx, sy);
            else ctx.moveTo(sx, sy);
          }
        }
        ctx.stroke();
      }
    }
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    // Forty frames a second up front, a slow drift when it is only a backdrop.
    const settled = presence < 0.3 && Math.abs(bus.presence - presence) < 0.02;
    if (now - last < (settled ? 160 : 21)) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    bus.fps += (1 / Math.max(dt, 0.001) - bus.fps) * 0.05;
    draw(dt);
  };
  const wake = () => {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  colors();
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  wake();

  return {
    points: () => N,
    recolor: colors,
    pointer(x, y) {
      px = x;
      py = y;
      if (x > -999) aim = (x / w) * 2 - 1;
    },
    hold(on) {
      held = on;
      idle = 0;
      if (on) spinX = spinY = 0;
    },
    press(on) {
      if (route.near() < REACH) return;
      if (on === null) story.release();
      else story.press(on);
    },
    drag(dx, dy, dt) {
      fresh = 0;
      const k = 1 / Math.max(120, spot.scale) / Math.max(dt, 0.008);
      spinX = spinX * 0.5 - dx * k * 0.58;
      spinY = spinY * 0.5 - dy * k * 0.58;
    },
    pulse(x, y) {
      if (still) return "";
      const near = route.near();
      const i = near === WORLD ? moons.under(x, y) : -1;
      if (i >= 0) {
        moons.smash(i);
        return "body";
      }
      if (near === WORLD) {
        cycle.now();
        return "world";
      }
      if (near >= REACH) return "";
      for (let i = 0; i < N; i++) {
        const dx = out[i * 3] - x;
        const dy = out[i * 3 + 1] - y;
        const m = Math.hypot(dx, dy) || 1;
        const f = Math.max(0, 1 - m / spot.scale) ** 2 * 24;
        push[i * 4 + 2] += (dx / m) * f;
        push[i * 4 + 3] += (dy / m) * f;
      }
      return "";
    },
    distance: (x, y) => (route.near() === WORLD && moons.under(x, y) >= 0 ? 0 : Math.hypot(x - spot.x, y - spot.y) / spot.scale),
    destroy() {
      gone = true;
      clearTimeout(later);
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
    },
  };
}
