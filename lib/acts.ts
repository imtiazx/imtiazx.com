// The shapes the hands move through: from one dot to a universe, to life, to a
// mind, to everything people built with it. Each one is glass, made of
// triangles, plus dots. Words are in content/story.ts. No three.js in here.

import { Kit, chip as chipBody, circle, type P } from "./bodies";
import { BRAIN_UNIT, brain as anatomy } from "./brain";

/** x, y, z, tone, then where it travels to from there, and when it starts. */
type Dot = [number, number, number, number, number, number, number, number];
type Rand = () => number;

export interface Act {
  tris: Float32Array;
  tones: number[];
  edges: [number[], number[]];
  dot(r: Rand): Dot;
}

const INK = 0;
const BRAND = 1;
const FAINT = 2;
const GHOST = 3;
/** The glass never needs more triangles than this. */
export const MAX_TRIS = 640;

const normal = (r: Rand) => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(6.2831853 * r());
const rest = (x: number, y: number, z: number, tone: number): Dot => [x, y, z, tone, 0, 0, 0, 0];
const run = (a: P, b: P, tone: number, at: number): Dot => [...a, tone, b[0] - a[0], b[1] - a[1], b[2] - a[2], at];
const around = (r: Rand, radius: number): P => {
  const c = r() * 2 - 1;
  const a = r() * 6.2831853;
  const q = Math.sqrt(1 - c * c) * radius;
  return [Math.cos(a) * q, c * radius, Math.sin(a) * q];
};
/** Tips a flat disc toward the visitor. */
const tip = (x: number, y: number, z: number, t = 0.5): P => [x, y * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - y * Math.sin(t)];

/** Everything in one place, and the last of it still falling in. */
const singularity = (k: Kit) => {
  k.knot([0, 0, 0], 0.07, 1, 2);
  return (r: Rand): Dot => {
    const q = r();
    if (q < 0.3) return rest(...around(r, 0.075 * Math.cbrt(r())), r() < 0.5 ? BRAND : INK);
    const a = r() * 6.2831853;
    if (q < 0.62) {
      // The thin bright ring.
      const d = 0.3 + Math.abs(normal(r)) * 0.025;
      return rest(...tip(Math.cos(a) * d, normal(r) * 0.004, Math.sin(a) * d, 0.38), r() < 0.5 ? BRAND : INK);
    }
    const d = 0.42 + r() * 0.6;
    const from = tip(Math.cos(a) * d, normal(r) * 0.02, Math.sin(a) * d, 0.38);
    const to = tip(Math.cos(a + 1.1) * 0.06, 0, Math.sin(a + 1.1) * 0.06, 0.38);
    return run(from, to, r() < 0.3 ? BRAND : FAINT, r());
  };
};

const universe = (k: Kit) => {
  k.knot([0, 0, 0], 0.15, 1, 2);
  const planets: [number, number, number][] = [[0.42, 0.6, 0.06], [0.62, 2.4, 0.09], [0.8, 4.3, 0.07], [0.98, 5.6, 0.12]];
  planets.forEach(([d, a, s], i) => {
    const p = tip(Math.cos(a) * d, 0, Math.sin(a) * d);
    k.knot(p, s, 0, i === 3 ? 2 : 1);
    if (i !== 3) return;
    // The show-off with the ring.
    const at = (t: number, q: number): P => {
      const [x, y, z] = tip(Math.cos(t) * q, 0, Math.sin(t) * q, 0.35);
      return [p[0] + x, p[1] + y, p[2] + z];
    };
    for (let j = 0; j < 14; j++) k.quad(at(j * 0.4488, 0.17), at((j + 1) * 0.4488, 0.17), at((j + 1) * 0.4488, 0.22), at(j * 0.4488, 0.22), 1);
  });
  return (r: Rand): Dot => {
    const q = r();
    if (q < 0.18) {
      const [d] = planets[Math.floor(r() * 4)];
      const a = r() * 6.2831853;
      return rest(...tip(Math.cos(a) * d, 0, Math.sin(a) * d), FAINT);
    }
    const core = q < 0.36;
    const d = core ? Math.abs(normal(r)) * 0.12 : 0.1 + r() ** 0.7 * 0.98;
    const a = core ? r() * 6.2831853 : Math.floor(r() * 3) * 2.0944 + d * 4.6 + normal(r) * 0.24;
    return rest(...tip(Math.cos(a) * d, normal(r) * (core ? 0.07 : 0.02), Math.sin(a) * d), d < 0.2 || r() < 0.16 ? BRAND : INK);
  };
};

const life = (k: Kit) => {
  const steps = 22;
  const at = (i: number, side: number): P => {
    const t = i / steps;
    const a = t * 9 + side * 3.14159;
    return [Math.cos(a) * 0.4 + (t - 0.5) * 0.5, (t - 0.5) * 2, Math.sin(a) * 0.4];
  };
  for (let s = 0; s < 2; s++) for (let i = 0; i < steps; i++) k.bar(at(i, s), at(i + 1, s), 0.055, 4);
  for (let i = 1; i < steps; i += 2) {
    const [a, b] = [at(i, 0), at(i, 1)];
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    k.bar(a, m, 0.03, 3, 1);
    k.bar(m, b, 0.03, 3);
  }
  return (r: Rand): Dot => {
    const i = 1 + 2 * Math.floor(r() * (steps / 2));
    return run(at(i, 0), at(i, 1), BRAND, r());
  };
};

/** The real one, if it has arrived. Otherwise a round placeholder. */
const mind = (k: Kit) => {
  if (!anatomy) {
    k.knot([0, 0, 0], 0.8, 0, 4);
    return (r: Rand): Dot => rest(...around(r, 0.8), GHOST);
  }
  const { position: p, index, groove, low } = anatomy;
  const at = (v: number): P => [(p[v * 3] / BRAIN_UNIT) * 0.96, (p[v * 3 + 1] / BRAIN_UNIT) * 0.96, (p[v * 3 + 2] / BRAIN_UNIT) * 0.96];
  // The glass brain is drawn from its own model. These are only sparks on it.
  const every = Math.floor(index.length / 3 / 300);
  for (let i = 0; i < 300; i++) {
    const t = i * every * 3;
    k.tri(at(index[t]), at(index[t + 1]), at(index[t + 2]), i % 7 ? 0 : 1);
  }
  return (r: Rand): Dot => {
    if (r() < 0.2) return run(at(Math.floor(r() * low)), at(Math.floor(r() * low)), BRAND, r());
    const v = Math.floor(r() * (p.length / 3));
    return rest(...at(v), groove[v] > 30 && r() < 0.7 ? INK : GHOST);
  };
};

const network = (k: Kit) => {
  const layers = [[-0.92, 3], [-0.3, 5], [0.32, 5], [0.92, 2]].map(([x, n], l) =>
    Array.from({ length: n }, (_, i): P => [x, (i - (n - 1) / 2) * 0.42, ((i + l) % 2 ? 0.22 : -0.22) * (n > 2 ? 1 : 0.4)]),
  );
  const links: [P, P][] = [];
  for (let l = 0; l < 3; l++) for (const a of layers[l]) for (const b of layers[l + 1]) links.push([a, b]);
  layers.forEach((row, l) => row.forEach((n, i) => k.knot(n, 0.115, (i + l) % 3 === 1 ? 1 : 0)));
  links.forEach(([a, b]) => k.bar(a, b, 0.006, 3));
  return (r: Rand): Dot => {
    const [a, b] = links[Math.floor(r() * links.length)];
    // Everything fires in waves, left to right.
    return run(a, b, r() < 0.75 ? BRAND : INK, (((0.9 - a[0]) * 0.55) % 1) + r() * r() * 0.22);
  };
};

const silicon = (k: Kit) => {
  chipBody(k, 6);
  // Copper tracks leaving every pin.
  const tracks: P[][] = [];
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const t = -0.475 + i * 0.19;
      const bend = t * 1.5;
      tracks.push([[t, s * 0.8, 0], [bend, s * 0.98, 0], [bend, s * 1.12, 0]], [[s * 0.8, t, 0], [s * 0.98, bend, 0], [s * 1.12, bend, 0]]);
    }
  return (r: Rand): Dot => {
    const t = tracks[Math.floor(r() * tracks.length)];
    if (r() < 0.45) return run([t[0][0] * 0.3, t[0][1] * 0.3, -0.24], [t[0][0], t[0][1], -0.06], BRAND, r());
    const i = Math.floor(r() * 2);
    const q = r();
    return rest(t[i][0] + (t[i + 1][0] - t[i][0]) * q, t[i][1] + (t[i + 1][1] - t[i][1]) * q, 0, q > 0.93 && i ? BRAND : FAINT);
  };
};

const coin = (k: Kit) => {
  const n = 28;
  k.ring(circle(n, 1), circle(n, 0.84), 0.13);
  const rim = circle(n, 0.84);
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % n];
    k.tri([...a, -0.05], [...b, -0.05], [0, 0, -0.05]);
    k.tri([...a, 0.05], [0, 0, 0.05], [...b, 0.05]);
  });
  // The letter. Two bowls on a stem, with the four small ticks.
  const w = 0.075;
  const z = -0.15;
  const line = (pts: [number, number][]) => pts.slice(1).forEach((p, i) => k.bar([...pts[i], z], [...p, z], w, 4, 1));
  const bowl = (y0: number, y1: number, x: number): [number, number][] => {
    const m = (y0 + y1) / 2;
    const h = (y1 - y0) / 2;
    return [[-0.26, y0], [x - h * 0.8, y0], ...[-0.9, -0.3, 0.3, 0.9].map((a): [number, number] => [x - h * 0.8 + Math.cos(a) * h, m + Math.sin(a) * h]), [x - h * 0.8, y1], [-0.26, y1]];
  };
  line([[-0.2, -0.46], [-0.2, 0.46]]);
  line(bowl(-0.46, -0.02, 0.26));
  line(bowl(-0.02, 0.46, 0.34));
  for (const x of [-0.08, 0.12]) {
    line([[x, -0.46], [x, -0.64]]);
    line([[x, 0.46], [x, 0.64]]);
  }
  return (r: Rand): Dot => {
    // New blocks, orbiting the edge.
    const a = r() * 6.2831853;
    const d = 1.16 + normal(r) * 0.012;
    return rest(...tip(Math.cos(a) * d, normal(r) * 0.01, Math.sin(a) * d, 0.3), r() < 0.35 ? BRAND : FAINT);
  };
};

const market = (k: Kit) => {
  // Open and close, top is up. It ends higher than it starts, like every pitch deck.
  const path = [0.55, 0.3, 0.42, 0.1, 0.24, -0.02, 0.2, -0.22, -0.08, -0.5, -0.34, -0.74];
  const at: P[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const x = -0.95 + i * 0.19;
    const [open, close] = [path[i], path[i + 1]];
    const up = close < open;
    const low = Math.max(open, close) + 0.07 + ((i * 7) % 5) * 0.035;
    const high = Math.min(open, close) - 0.06 - ((i * 3) % 4) * 0.045;
    k.box([x, (open + close) / 2, 0], [0.12, Math.abs(close - open) + 0.03, 0.16], up ? 1 : 0);
    k.box([x, (low + high) / 2, 0], [0.018, low - high, 0.018], up ? 1 : 0);
    at.push([x, close - 0.02, -0.12]);
  }
  k.box([0, 0.86, 0], [2.1, 0.015, 0.3]);
  return (r: Rand): Dot => {
    const q = r();
    if (q < 0.55) {
      const i = Math.floor(r() * (at.length - 1));
      return run(at[i], at[i + 1], BRAND, (i / at.length + r() * r() * 0.12) % 1);
    }
    // Volume, along the floor.
    const i = Math.floor(r() * at.length);
    return rest(at[i][0] + (r() - 0.5) * 0.12, 0.85 - r() * (0.06 + ((i * 5) % 7) * 0.025), (r() - 0.5) * 0.16, FAINT);
  };
};

/** A lock that has seen every prompt injection. The attacks stop at the shell. */
const security = (k: Kit) => {
  const o: [number, number][] = [[-0.62, -0.06], [-0.54, -0.14], [0.54, -0.14], [0.62, -0.06], [0.62, 0.7], [0.54, 0.78], [-0.54, 0.78], [-0.62, 0.7]];
  k.ring(o, o.map(([x, y]) => [x * 0.84, 0.32 + (y - 0.32) * 0.8]), 0.24);
  const g = (i: number, j: number, z: number): P => [-0.52 + i * 0.26, -0.05 + j * 0.185, z];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      k.quad(g(i, j, -0.2), g(i + 1, j, -0.2), g(i + 1, j + 1, -0.2), g(i, j + 1, -0.2));
      k.quad(g(i, j, 0.2), g(i, j + 1, 0.2), g(i + 1, j + 1, 0.2), g(i + 1, j, 0.2));
    }
  const bow = Array.from({ length: 11 }, (_, i): P => {
    const a = Math.PI + (i / 10) * Math.PI;
    return [Math.cos(a) * 0.38, -0.42 + Math.sin(a) * 0.4, 0];
  });
  const arch: P[] = [[-0.38, -0.12, 0], ...bow, [0.38, -0.12, 0]];
  arch.slice(1).forEach((p, i) => k.bar(arch[i], p, 0.09, 6));
  k.knot([0, 0.24, -0.24], 0.13, 1, 2);
  k.box([0, 0.46, -0.24], [0.1, 0.28, 0.1], 1);
  return (r: Rand): Dot => {
    const out = around(r, 1);
    if (r() < 0.4) return rest(out[0] * 1.02, out[1] * 1.02, out[2] * 1.02, r() < 0.12 ? BRAND : FAINT);
    // Comes in hot, gets as far as the shell.
    const c = Math.floor(r() * 9) * 0.7;
    const from: P = [Math.cos(c) * 1.5, Math.sin(c) * 0.9, Math.sin(c * 3) * 0.9];
    const l = Math.hypot(...from);
    return run(from, [from[0] / l, from[1] / l, from[2] / l], BRAND, (c * 0.31 + r() * r() * 0.3) % 1);
  };
};

/** How many of the dots do something of their own. The rest draw the glass. */
const recipes: [(k: Kit) => (r: Rand) => Dot, number][] = [
  [singularity, 0.95],
  [universe, 0.8],
  [life, 0.2],
  [mind, 1],
  [network, 0.42],
  [silicon, 0.34],
  [coin, 0.14],
  [market, 0.3],
  [security, 0.36],
];
export const ACTS = recipes.length;
/** The one drawn with the real brain model. */
export const MIND = 3;

const made: Act[] = [];
export function act(i: number): Act {
  if (made[i]) return made[i];
  const k = new Kit();
  const own = recipes[i][0](k);
  const share = recipes[i][1];
  if (k.tones.length > MAX_TRIS) throw new Error(`Act ${i} has ${k.tones.length} triangles`);
  // Long edges get more dots, so lines look evenly drawn.
  const list = [...k.edges[0], ...k.edges[1]];
  const plain = k.edges[0].length / 6;
  const sums: number[] = [];
  let total = 0;
  for (let e = 0; e < list.length; e += 6)
    sums.push((total += Math.hypot(list[e + 3] - list[e], list[e + 4] - list[e + 1], list[e + 5] - list[e + 2])));
  return (made[i] = {
    tris: Float32Array.from(k.tris),
    tones: k.tones,
    edges: k.edges,
    dot(r) {
      if (!sums.length || r() < share) return own(r);
      const goal = r() * total;
      let lo = 0;
      let hi = sums.length - 1;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (sums[m] < goal) lo = m + 1;
        else hi = m;
      }
      const e = lo * 6;
      const t = r();
      const at = (c: number) => list[e + c] + (list[e + 3 + c] - list[e + c]) * t + normal(r) * 0.004;
      return rest(at(0), at(1), at(2), r() < 0.4 ? FAINT : lo < plain ? INK : BRAND);
    },
  });
}
/** Built again on next use. For when the brain model turns up late. */
export const forget = (i: number) => delete made[i];
