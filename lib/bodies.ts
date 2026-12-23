// The small mesh worlds that circle the big one. Each stands for something
// Imtiaz spends his time on, and none of them needs a label. Drawn by both
// engines, so there is no three.js in here.

import { ball } from "./world";

export type P = [number, number, number];

/** A shape being put together, triangle by triangle. `tone` 1 is the orange part. */
export class Kit {
  tris: number[] = [];
  tones: number[] = [];
  /** Plain lines, then orange ones. */
  edges: [number[], number[]] = [[], []];
  tri(a: P, b: P, c: P, tone = 0) {
    this.tris.push(...a, ...b, ...c);
    this.tones.push(tone);
  }
  quad(a: P, b: P, c: P, d: P, tone = 0) {
    this.tri(a, b, c, tone);
    this.tri(a, c, d, tone);
    this.edges[tone].push(...a, ...b, ...b, ...c, ...c, ...d, ...d, ...a);
  }
  box([x, y, z]: P, [w, h, d]: P, tone = 0) {
    const v = (i: number): P => [x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2];
    for (const f of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
      this.quad(v(f[0]), v(f[1]), v(f[2]), v(f[3]), tone);
  }
  /** A bar between two spots, with `n` sides. */
  bar(a: P, b: P, r: number, n = 4, tone = 0) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...d);
    const [x, y, z] = d.map((k) => k / l);
    const u: P = Math.abs(z) < 0.9 ? [y, -x, 0] : [0, z, -y];
    const m = Math.hypot(...u);
    const p = u.map((k) => k / m);
    const q = [y * p[2] - z * p[1], z * p[0] - x * p[2], x * p[1] - y * p[0]];
    const at = (o: P, i: number): P => {
      const t = ((i + 0.5) / n) * 6.28319;
      return [0, 1, 2].map((k) => o[k] + (p[k] * Math.cos(t) + q[k] * Math.sin(t)) * r) as P;
    };
    for (let i = 0; i < n; i++) this.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), tone);
  }
  knot([x, y, z]: P, r: number, tone = 0, cut = 1) {
    const s = ball(cut);
    for (let i = 0; i < s.length; i += 9) {
      const c = [0, 3, 6].map((k): P => [x + s[i + k] * r, y + s[i + k + 1] * r, z + s[i + k + 2] * r]);
      this.tri(c[0], c[1], c[2], tone);
      this.edges[tone].push(...c[0], ...c[1], ...c[1], ...c[2]);
    }
  }
  /** Two outlines of equal length, filled between and given depth. */
  ring(outer: [number, number][], inner: [number, number][], d: number, tone = 0) {
    const n = outer.length;
    const o = (i: number, z: number): P => [...outer[i % n], z];
    const k = (i: number, z: number): P => [...inner[i % n], z];
    for (let i = 0; i < n; i++) {
      this.quad(o(i, -d), o(i + 1, -d), k(i + 1, -d), k(i, -d), tone);
      this.quad(o(i, d), k(i, d), k(i + 1, d), o(i + 1, d), tone);
      this.quad(o(i, -d), o(i, d), o(i + 1, d), o(i + 1, -d), tone);
      this.quad(k(i, -d), k(i + 1, -d), k(i + 1, d), k(i, d), tone);
    }
  }
}

export const circle = (n: number, r: number, turn = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.28319 + turn) * r, Math.sin((i / n) * 6.28319 + turn) * r]);

/** Engineering, the day job. */
const gear = (k: Kit) => {
  const teeth = 9;
  const outer = Array.from({ length: teeth * 4 }, (_, i): [number, number] => {
    const a = ((i + [0.1, -0.1, 0.1, -0.1][i % 4]) / (teeth * 4)) * 6.28319;
    const r = i % 4 < 2 ? 1 : 0.75;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  k.ring(outer, circle(teeth * 4, 0.42), 0.2);
  k.ring(circle(12, 0.27), circle(12, 0.13), 0.24, 1);
};

/** AI: a very small neural network. */
const net = (k: Kit) => {
  const layers = [[-0.8, 3], [0, 4], [0.8, 2]].map(([x, n]) =>
    Array.from({ length: n }, (_, i): P => [x, (i - (n - 1) / 2) * 0.56, i % 2 ? 0.22 : -0.16]),
  );
  for (let l = 0; l < 2; l++) for (const a of layers[l]) for (const b of layers[l + 1]) k.bar(a, b, 0.022, 3);
  layers.forEach((row, l) => row.forEach((p) => k.knot(p, 0.19, l === 1 ? 1 : 0)));
};

/** Crypto: blocks, chained. */
const chain = (k: Kit) => {
  const at: P[] = [[-0.68, 0.52, 0.2], [0, 0, 0], [0.68, -0.52, -0.2]];
  at.forEach((p, i) => k.box(p, [0.56, 0.56, 0.56], i === 1 ? 1 : 0));
  k.bar(at[0], at[1], 0.09, 6);
  k.bar(at[1], at[2], 0.09, 6);
};

/** Evaluation: look closer before you believe it. */
const lens = (k: Kit) => {
  const n = 18;
  const m = 6;
  const at = (i: number, j: number): P => {
    const a = (i / n) * 6.28319;
    const b = (j / m) * 6.28319;
    const r = 0.6 + Math.cos(b) * 0.11;
    return [Math.cos(a) * r - 0.24, Math.sin(a) * r - 0.24, Math.sin(b) * 0.11];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) k.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  k.bar([0.24, 0.24, 0], [0.42, 0.42, 0], 0.07, 6);
  k.bar([0.4, 0.4, 0], [0.98, 0.98, 0], 0.13, 6);
  // What it is looking at: three results, one taller than it should be.
  [0.2, 0.34, 0.56].forEach((h, i) => k.box([-0.46 + i * 0.22, 0.04 - h / 2, 0], [0.13, h, 0.13], i === 2 ? 1 : 0));
};

/** Responsible AI. */
const shield = (k: Kit) => {
  const edge: [number, number][] = [[0, -1], [0.38, -0.84], [0.8, -0.72], [0.8, -0.1], [0.68, 0.34], [0.4, 0.72], [0, 1]];
  const all = [...edge, ...edge.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])];
  k.ring(all, all.map(([x, y]) => [x * 0.82, y * 0.82]), 0.17);
  const inner = all.map(([x, y]): P => [x * 0.82, y * 0.82, -0.12]);
  const mid = inner.map(([x, y]): P => [x * 0.5, y * 0.5, -0.24]);
  inner.forEach((p, i) => {
    const j = (i + 1) % inner.length;
    k.tri(p, inner[j], mid[j]);
    k.tri(p, mid[j], mid[i]);
    k.tri(mid[i], mid[j], [0, 0, -0.28]);
  });
  k.bar([-0.34, 0.02, -0.36], [-0.08, 0.3, -0.36], 0.09, 4, 1);
  k.bar([-0.08, 0.3, -0.36], [0.38, -0.3, -0.36], 0.09, 4, 1);
};

/** Linux: a terminal, waiting. */
const terminal = (k: Kit) => {
  const o: [number, number][] = [[-1, -0.6], [-0.88, -0.74], [0.88, -0.74], [1, -0.6], [1, 0.6], [0.88, 0.74], [-0.88, 0.74], [-1, 0.6]];
  k.ring(o, o.map(([x, y]) => [x * 0.9, y * 0.86]), 0.14);
  const g = (i: number, j: number): P => [-0.9 + (i / 5) * 1.8, -0.62 + (j / 4) * 1.24, 0.08];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) k.quad(g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1));
  k.bar([-0.58, -0.32, -0.12], [-0.2, 0, -0.12], 0.085, 4, 1);
  k.bar([-0.2, 0, -0.12], [-0.58, 0.32, -0.12], 0.085, 4, 1);
  k.box([0.28, 0.32, -0.12], [0.56, 0.14, 0.14], 1);
};

/** Open source: somebody forked it. */
const fork = (k: Kit) => {
  k.bar([-0.42, 0.8, 0], [-0.42, -0.8, 0], 0.06, 5);
  const bend = Array.from({ length: 6 }, (_, i): P => {
    const t = i / 5;
    return [-0.42 + 0.95 * (t * t * (3 - 2 * t)), 0.42 - 0.72 * t, 0];
  });
  for (let i = 0; i < 5; i++) k.bar(bend[i], bend[i + 1], 0.06, 5);
  k.knot([-0.42, 0.8, 0], 0.25, 0, 1);
  k.knot([-0.42, -0.8, 0], 0.25, 0, 1);
  k.knot([0.55, -0.36, 0], 0.34, 1, 2);
};

/** Technology, in general. */
export const chip = (k: Kit, pins = 4) => {
  k.box([0, 0, 0], [1.26, 1.26, 0.2]);
  k.box([0, 0, -0.16], [0.62, 0.62, 0.14], 1);
  for (let i = 0; i < pins; i++) {
    const t = pins === 4 ? -0.45 + i * 0.3 : -0.475 + (i * 0.95) / (pins - 1);
    for (const s of [-1, 1]) {
      k.box([t, s * 0.8, 0], [0.11, 0.34, 0.08]);
      k.box([s * 0.8, t, 0], [0.34, 0.11, 0.08]);
    }
  }
};

/** In the order they are handed out to the orbits below. */
const shapes = [net, chain, shield, lens, gear, terminal, fork, chip];

/** Three rings around the world. `tilt` and `lean` are in radians. */
export const orbits = [
  { r: 1.25, tilt: 0.62, lean: -0.42 },
  { r: 1.36, tilt: 0.55, lean: 0.5 },
  { r: 1.47, tilt: 0.36, lean: 0.02 },
];
/** Radians a second. One pace for all, so they stay evenly spread and never pile up. */
const PACE = 0.3;
export const onOrbit = (o: (typeof orbits)[number], a: number, r = o.r): P => {
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  const y = z * Math.sin(o.tilt);
  return [x * Math.cos(o.lean) - y * Math.sin(o.lean), x * Math.sin(o.lean) + y * Math.cos(o.lean), z * Math.cos(o.tilt)];
};

export const BODIES = shapes.length;
export interface Bodies {
  tris: Float32Array;
  /** Per triangle. */
  tones: number[];
  owner: number[];
  /** Per body: x1, y1, z1, x2, y2, z2 per line. For the 2D engine. */
  edges: [number[], number[]][];
}
let made: Bodies | null = null;
export function bodies(): Bodies {
  if (made) return made;
  const tris: number[] = [];
  const tones: number[] = [];
  const owner: number[] = [];
  const edges: Bodies["edges"] = [];
  shapes.forEach((build, i) => {
    const k = new Kit();
    build(k);
    tris.push(...k.tris);
    tones.push(...k.tones);
    k.tones.forEach(() => owner.push(i));
    edges.push(k.edges);
  });
  made = { tris: Float32Array.from(tris), tones, owner, edges };
  return made;
}

export interface Around {
  /** Turns a spot on the world into screen axes. */
  face(x: number, y: number, z: number): number[];
  /** Pixels. */
  x: number;
  y: number;
  scale: number;
  px: number;
  py: number;
  /** Pointer speed in pixels a second. */
  vx: number;
  vy: number;
  burst: number;
  still: boolean;
}

/** Keeps the bodies moving. Flick the pointer and they speed up, or turn back. */
export function createSatellites() {
  const seats = shapes.map((_, i) => ({ o: orbits[i % 3], ring: i % 3, at: (i / BODIES) * 6.28319 }));
  let run = 0;
  let fling = 0;
  let clock = 0;
  const since = new Float32Array(BODIES).fill(99);
  return {
    /** x, y, z in screen axes and size, per body. */
    spot: new Float32Array(BODIES * 4),
    /** Column-major 3x3 per body. */
    turn: new Float32Array(BODIES * 9),
    /** 0 is whole, 1 is in pieces. */
    gone: new Float32Array(BODIES),
    hot: new Float32Array(BODIES),
    /** Pixels, so the pointer can find them. */
    seen: new Float32Array(BODIES * 3),
    size: 0.165,
    under(x: number, y: number) {
      for (let i = 0; i < BODIES; i++)
        if (Math.hypot(x - this.seen[i * 3], y - this.seen[i * 3 + 1]) < this.seen[i * 3 + 2]) return i;
      return -1;
    },
    smash(i: number) {
      if (since[i] > 1.2) since[i] = 0;
    },
    step(dt: number, a: Around) {
      clock += dt;
      const speed = Math.hypot(a.vx, a.vy);
      if (!a.still) {
        fling += (a.vx / Math.max(400, innerWidth)) * dt * 5;
        fling = Math.max(-5, Math.min(5, fling * Math.exp(-dt * 1.1)));
        run += (PACE + fling) * dt;
      }
      this.size = innerWidth < 760 ? 0.24 : 0.165;
      const near = this.under(a.px, a.py);
      if (near >= 0 && speed > 900 && !a.still) this.smash(near);
      seats.forEach((s, i) => {
        since[i] += dt;
        // The shock leaves the world and reaches the far ones last.
        const k = Math.min(1, Math.max(0, a.burst * 1.5 - 0.12 - s.ring * 0.16));
        const shock = k * k * (3 - 2 * k);
        const t = since[i];
        const own = t < 0.35 ? 1 - (1 - t / 0.35) ** 3 : t < 0.9 ? 1 : t < 2.3 ? 1 - ((t - 0.9) / 1.4) ** 2 * (3 - (2 * (t - 0.9)) / 1.4) : 0;
        const gone = Math.max(shock, own);
        this.gone[i] = gone;
        this.hot[i] += ((near === i ? 1 : 0) - this.hot[i]) * (1 - Math.exp(-dt * 9));
        const [x, y, z] = a.face(...onOrbit(s.o, s.at + run, s.o.r * (1 + shock * 0.16)));
        // Nearer ones grow, but only a little, so none of them takes over.
        const size = this.size * (1 + this.hot[i] * 0.22) * (1 + z * 0.3) ** 0.55;
        this.spot.set([x, y, z, size], i * 4);
        const d = 1 / (1 + z * 0.3);
        this.seen.set([a.x + x * a.scale * d, a.y + y * a.scale * d, size * a.scale * d * 1.05], i * 3);
        // Sways instead of spinning, so you can always tell what it is.
        const q = a.still ? 0.5 : clock * 0.8 + i * 1.7;
        const yaw = Math.sin(q) * 0.62 + fling * 0.12;
        const pitch = Math.sin(q * 0.73 + i) * 0.26 + 0.1;
        const roll = Math.sin(q * 0.41 + i * 2) * 0.14 + (i === 4 && !a.still ? clock * 0.9 : 0);
        const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
        const m = (u: number, v: number, w: number): P => {
          const x1 = u * cr - v * sr;
          const y1 = u * sr + v * cr;
          const x2 = x1 * cy + w * sy;
          const z2 = w * cy - x1 * sy;
          return [x2, y1 * cp - z2 * sp, y1 * sp + z2 * cp];
        };
        this.turn.set([...m(1, 0, 0), ...m(0, 1, 0), ...m(0, 0, 1)], i * 9);
      });
    },
  };
}
