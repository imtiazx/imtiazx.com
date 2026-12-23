import { world as shell } from "./world";
import { onOrbit, orbits } from "./bodies";
import { BRAIN_UNIT, brain as anatomy } from "./brain";
import { ORB, hands as palms } from "./hands";

// Shapes for the point field. Every shape describes the same N points, so the
// field can glide from any one to the next. Coordinates are roughly -1..1.

export type FormationId =
  | "world"
  | "distribution"
  | "threshold"
  | "network"
  | "brain"
  | "cubesA"
  | "cubesB"
  | "galaxy"
  | "reach"
  | "hold";

export const INK = 0;
export const BRAND = 1;
export const FAINT = 2;
/** Barely there. Used where a mesh carries the shape instead. */
export const GHOST = 3;

export interface Formation {
  base: Float32Array; // x, y, z per point
  flow: Float32Array; // vector each point travels along, usually zero
  phase: Float32Array;
  /** Bends each path toward the middle of the shape. 0 is a straight line. */
  bow: number;
  tone: Uint8Array;
  lines: Float32Array; // x1, y1, z1, x2, y2, z2 per guide line
}

/** Small seeded generator, so every visitor sees the same field. */
export function rng(seed: number) {
  let a = seed * 7919;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rand: () => number) {
  const u = Math.max(rand(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * rand());
}

const blank = (n: number, lines: number[] = []): Formation => ({
  base: new Float32Array(n * 3),
  flow: new Float32Array(n * 3),
  phase: new Float32Array(n),
  bow: 0,
  tone: new Uint8Array(n),
  lines: new Float32Array(lines),
});

const put = (f: Formation, i: number, x: number, y: number, z: number, tone = INK) => {
  f.base[i * 3] = x;
  f.base[i * 3 + 1] = y;
  f.base[i * 3 + 2] = z;
  f.tone[i] = tone;
};

/** Shell, signals and a small galaxy at the heart. The glass itself is drawn by the engine. */
function world(n: number): Formation {
  const f = blank(n);
  const r = rng(11);
  const { nodes, edges } = shell();
  const small = n < 9000;
  const lit = nodes.map(() => r() < 0.13);
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.27) {
      // The heart: a tilted spiral, bright in the middle.
      const q = r() ** 0.75 * 0.5;
      const a = q * 9 + Math.floor(r() * 3) * 2.094 + gaussian(r) * 0.26;
      const x = Math.cos(a) * q;
      const z = Math.sin(a) * q;
      const y = gaussian(r) * 0.035 * (1.3 - q);
      put(f, i, x * 0.95 - y * 0.3, y * 0.9 + z * 0.42 + x * 0.2, z * 0.85, q < 0.2 || r() < 0.22 ? BRAND : INK);
    } else if (k < 0.5) {
      const v = Math.floor(r() * nodes.length);
      const m = lit[v] ? 0.02 : 0.011;
      put(f, i, ...(nodes[v].map((c) => c + gaussian(r) * m) as [number, number, number]), lit[v] ? BRAND : INK);
    } else if (k < (small ? 0.62 : 0.74)) {
      const [a, b] = edges[Math.floor(r() * edges.length)];
      put(f, i, ...(nodes[a].map((c) => c * 1.002) as [number, number, number]), INK);
      for (let c = 0; c < 3; c++) f.flow[i * 3 + c] = nodes[b][c] - nodes[a][c];
      f.phase[i] = r();
    } else if (k < 0.83) {
      // Thoughts on their way from the heart to the surface.
      const v = Math.floor(r() * nodes.length);
      put(f, i, ...(nodes[v].map((c) => c * 0.2 + gaussian(r) * 0.006) as [number, number, number]), BRAND);
      for (let c = 0; c < 3; c++) f.flow[i * 3 + c] = nodes[v][c] * 0.66;
      f.phase[i] = (v * 0.37) % 1 + r() * r() * 0.16;
    } else {
      // The tracks the small bodies run on.
      const o = orbits[Math.floor(r() * orbits.length)];
      const dust = r() < 0.3;
      const [x, y, z] = onOrbit(o, r() * 6.2832, o.r + gaussian(r) * (dust ? 0.05 : 0.004));
      put(f, i, x, y + gaussian(r) * (dust ? 0.02 : 0.002), z, r() < 0.06 ? BRAND : dust ? FAINT : INK);
    }
  }
  if (small) f.lines = new Float32Array(edges.flatMap(([a, b]) => [...nodes[a], ...nodes[b]]));
  return f;
}

/** Stacks points into columns, the way a dot histogram is drawn. */
function stack(f: Formation, xs: number[], tones: number[], floor: number, height: number, bins: number, curve: (x: number) => number) {
  const counts = new Array<number>(bins).fill(0);
  const slot = xs.map((x) => Math.min(bins - 1, Math.max(0, Math.floor(((x + 1.15) / 2.3) * bins))));
  slot.forEach((s) => counts[s]++);
  const max = Math.max(...counts);
  const step = Math.min(height / max, 0.05);
  const depth = xs.length > 4000 ? 0.34 : 0.16;
  const fill = new Array<number>(bins).fill(0);
  const r = rng(5);
  xs.forEach((x, i) => {
    // With points to spare, fill the space under the true curve.
    if (xs.length > 4000) return put(f, i, x, floor - r() * height * curve(x), (r() - 0.5) * depth, tones[i]);
    const s = slot[i];
    put(f, i, ((s + 0.5) / bins) * 2.3 - 1.15, floor - fill[s]++ * step, (r() - 0.5) * depth, tones[i]);
  });
}

const binsFor = (n: number) => Math.min(84, Math.round(Math.sqrt(n) * 1.25));

function distribution(n: number): Formation {
  const f = blank(n, [-1.2, 0.72, 0, 1.2, 0.72, 0]);
  const r = rng(21);
  const z = Array.from({ length: n }, () => gaussian(r));
  stack(f, z.map((v) => v * 0.36), z.map((v) => (Math.abs(v) > 1.96 ? BRAND : INK)), 0.68, 1.42, binsFor(n), (x) => Math.exp(-((x / 0.36) ** 2) / 2));
  return f;
}

function threshold(n: number): Formation {
  const cut = 0.04;
  const f = blank(n, [-1.2, 0.72, 0, 1.2, 0.72, 0, cut, -0.95, 0, cut, 0.86, 0]);
  const r = rng(33);
  const xs: number[] = [];
  const tones: number[] = [];
  for (let i = 0; i < n; i++) {
    const good = r() < 0.6;
    const x = good ? 0.46 + gaussian(r) * 0.27 : -0.42 + gaussian(r) * 0.26;
    xs.push(x);
    tones.push(good ? INK : x > cut ? BRAND : FAINT);
  }
  stack(f, xs, tones, 0.68, 1.35, binsFor(n), (x) =>
    Math.exp(-(((x - 0.46) / 0.27) ** 2) / 2) + 0.69 * Math.exp(-(((x + 0.42) / 0.26) ** 2) / 2));
  return f;
}

function network(n: number): Formation {
  const r = rng(58);
  const nodes: [number, number, number][] = [[0, 0, 0]];
  const count = 13;
  for (let k = 0; k < count; k++) {
    const y = 1 - ((k + 0.5) / count) * 2;
    const a = k * 2.399963;
    const q = Math.sqrt(1 - y * y);
    nodes.push([Math.cos(a) * q * 1.02, y * 0.88, Math.sin(a) * q * 0.9]);
  }
  const edges: [number, number][] = [];
  for (let k = 1; k <= count; k++) {
    edges.push([0, k]);
    let best = -1;
    let bd = 9;
    for (let j = 1; j <= count; j++) {
      if (j === k || edges.some(([a, b]) => (a === j && b === k) || (a === k && b === j))) continue;
      const d = Math.hypot(nodes[j][0] - nodes[k][0], nodes[j][1] - nodes[k][1], nodes[j][2] - nodes[k][2]);
      if (d < bd) [bd, best] = [d, j];
    }
    if (best > 0) edges.push([k, best]);
  }
  const f = blank(n, edges.flatMap(([a, b]) => [...nodes[a], ...nodes[b]]));
  for (let i = 0; i < n; i++) {
    if (r() < 0.76) {
      const k = r() < 0.2 ? 0 : 1 + Math.floor(r() * count);
      const rad = (k === 0 ? 0.24 : 0.105) * Math.cbrt(r());
      const a = r() * 6.2832;
      const c = r() * 2 - 1;
      const q = Math.sqrt(1 - c * c);
      const [x, y, z] = nodes[k];
      put(f, i, x + Math.cos(a) * q * rad, y + c * rad, z + Math.sin(a) * q * rad);
    } else {
      const [a, b] = edges[Math.floor(r() * edges.length)];
      put(f, i, nodes[a][0], nodes[a][1], nodes[a][2], BRAND);
      for (let c = 0; c < 3; c++) f.flow[i * 3 + c] = nodes[b][c] - nodes[a][c];
      f.phase[i] = r();
    }
  }
  return f;
}

/**
 * The dots that go with the glass brain. Most settle on its surface and nearly
 * vanish. The orange ones run along nerve paths through the middle.
 */
function brain(n: number): Formation {
  const f = blank(n);
  const r = rng(77);
  if (!anatomy) {
    // The model is still on its way: a plain ball holds its place.
    for (let i = 0; i < n; i++) {
      const y = r() * 2 - 1;
      const a = r() * 6.2832;
      const q = Math.sqrt(1 - y * y);
      put(f, i, Math.cos(a) * q, y * 0.82, Math.sin(a) * q * 0.8, GHOST);
    }
    return f;
  }
  const { position: p, index, groove, low } = anatomy;
  const at = (v: number, c: number) => p[v * 3 + c] / BRAIN_UNIT;
  const faces = index.length / 3;
  const sum = new Float32Array(faces);
  let total = 0;
  for (let t = 0; t < faces; t++) {
    const [a, b, c] = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]];
    const u = [0, 1, 2].map((k) => at(b, k) - at(a, k));
    const v = [0, 1, 2].map((k) => at(c, k) - at(a, k));
    total += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    sum[t] = total;
  }
  const paths = Array.from({ length: 150 }, () => {
    const a = Math.floor(r() * low);
    let b = a;
    for (let k = 0; k < 20 && Math.hypot(at(a, 0) - at(b, 0), at(a, 1) - at(b, 1), at(a, 2) - at(b, 2)) < 0.8; k++)
      b = Math.floor(r() * low);
    return [a, b, r()];
  });
  f.bow = 0.42;
  const small = n < 9000;
  for (let i = 0; i < n; i++) {
    if (r() < (small ? 0.24 : 0.13)) {
      const [a, b, start] = paths[Math.floor(r() * paths.length)];
      const loose = 0.016;
      put(f, i, at(a, 0) * 0.96 + gaussian(r) * loose, at(a, 1) * 0.96 + gaussian(r) * loose, at(a, 2) * 0.96 + gaussian(r) * loose, BRAND);
      for (let c = 0; c < 3; c++) f.flow[i * 3 + c] = (at(b, c) - at(a, c)) * 0.96;
      // Dots travel in short bursts, the way signals do.
      f.phase[i] = start + r() * r() * 0.3;
      continue;
    }
    const goal = r() * total;
    let lo = 0;
    let hi = faces - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (sum[m] < goal) lo = m + 1;
      else hi = m;
    }
    let u = r();
    let v = r();
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const [a, b, c] = [index[lo * 3], index[lo * 3 + 1], index[lo * 3 + 2]];
    const mix = (k: number) => at(a, k) + (at(b, k) - at(a, k)) * u + (at(c, k) - at(a, k)) * v;
    put(f, i, mix(0), mix(1), mix(2), GHOST);
  }
  if (small) {
    // Without a graphics card the folds are drawn as thin lines instead.
    const seen = new Set<number>();
    const out: number[] = [];
    for (let t = 0; t < index.length; t++) {
      const a = index[t];
      const b = index[t % 3 === 2 ? t - 2 : t + 1];
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      if (a < low ? groove[a] < 34 || groove[b] < 34 || t % 2 : t % 5) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(at(a, 0), at(a, 1), at(a, 2), at(b, 0), at(b, 1), at(b, 2));
    }
    f.lines = new Float32Array(out);
  }
  return f;
}

/**
 * 1729 is the smallest number that is a sum of two cubes in two ways:
 * 9^3 + 10^3 and 1^3 + 12^3. These are both, using the same dots.
 */
function cubes(n: number, second: boolean): Formation {
  const f = blank(n);
  const r = rng(1729);
  const s = second ? 0.108 : 0.112;
  const [a, b, xa, xb] = second ? [1, 12, -1.12, 0.2] : [9, 10, -0.72, 0.6];
  for (let i = 0; i < n; i++) {
    const k = i % 1729;
    // Which cube the dot starts in decides its color, so you can follow it.
    const tone = k < 729 ? BRAND : INK;
    const inA = k < a ** 3;
    const side = inA ? a : b;
    const j = inA ? k : k - a ** 3;
    const cx = j % side;
    const cy = Math.floor(j / side) % side;
    const cz = Math.floor(j / (side * side));
    const c = (side - 1) / 2;
    // With points to spare, every dot becomes a small ball of dots.
    const m = n > 3000 ? 0.024 : 0;
    put(
      f,
      i,
      (inA ? xa : xb) + (cx - c) * s + gaussian(r) * m * 0.42,
      (cy - c) * s + gaussian(r) * m * 0.42,
      (cz - c) * s + gaussian(r) * m * 0.42,
      tone,
    );
  }
  return f;
}

function galaxy(n: number): Formation {
  const f = blank(n);
  const r = rng(404);
  for (let i = 0; i < n; i++) {
    const core = r() < 0.2;
    const d = core ? Math.abs(gaussian(r)) * 0.13 : 0.1 + Math.pow(r(), 0.72) * 1.1;
    const arm = Math.floor(r() * 3) * 2.0944;
    const loose = gaussian(r) * (0.13 + 0.12 * (1 - d));
    const a = core ? r() * 6.2832 : arm + d * 4.4 + loose;
    const lift = gaussian(r) * (core ? 0.085 : 0.022);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    // Tilt the disc toward the viewer.
    put(f, i, x, z * 0.5 + lift * 0.86, z * 0.86 - lift * 0.5, d < 0.2 || r() < 0.16 ? BRAND : r() < 0.4 ? FAINT : INK);
  }
  return f;
}

/**
 * The end of the story: two hands and the world they keep whole. People are
 * dots, machines are mesh, and the orange ones run from the palms up into it.
 */
function held(n: number, together: boolean): Formation {
  const f = blank(n);
  const r = rng(2027);
  const { nodes, edges } = shell();
  const orb = (v: number[], k = 1): [number, number, number] => [ORB.x + v[0] * ORB.r * k, ORB.y + v[1] * ORB.r * k, ORB.z + v[2] * ORB.r * k];
  // A small knowledge graph lives inside.
  const ideas = Array.from({ length: 17 }, () => {
    const y = r() * 2 - 1;
    const a = r() * 6.2832;
    const q = Math.sqrt(1 - y * y);
    const d = 0.2 + r() * 0.5;
    return [Math.cos(a) * q * d, y * d, Math.sin(a) * q * d];
  });
  const links: [number, number][] = [];
  ideas.forEach((p, i) =>
    ideas
      .map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j])
      .sort((x, y) => x[0] - y[0])
      .slice(1, 4)
      .forEach(([, j]) => i < j && links.push([i, j])),
  );
  const small = n < 9000;
  const skin = palms && (together ? palms.near : palms.far);
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < (small ? 0.5 : 0.4)) {
      if (!skin || !palms) {
        put(f, i, (r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.5), 0.1 + r() * 0.8, 0, GHOST);
        continue;
      }
      const t = Math.floor(r() * (palms.index.length / 3)) * 3;
      let u = r();
      let v = r();
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      const [a, b, c] = [palms.index[t] * 3, palms.index[t + 1] * 3, palms.index[t + 2] * 3];
      const mix = (q: number) => skin[a + q] + (skin[b + q] - skin[a + q]) * u + (skin[c + q] - skin[a + q]) * v;
      // Brightest where the surface turns away, which is what draws the outline.
      const rim = 1 - Math.abs(palms.normal[a + 2]);
      const y = mix(1);
      const cuff = Math.min(1, Math.max(0, ((together ? 0.86 : 1.2) - y) / 0.3));
      put(f, i, mix(0), y, mix(2), r() < rim * rim * 0.75 * cuff ? INK : GHOST);
    } else if (k < (small ? 0.58 : 0.52)) {
      // Warmth, rising from the palms into the world.
      const s = skin && palms ? Math.floor((r() * skin.length) / 3) * 3 : -1;
      const from = s >= 0 ? [skin![s], skin![s + 1], skin![s + 2]] : [0, 0.6, 0];
      const to = orb(ideas[Math.floor(r() * ideas.length)]);
      if (from[1] > 0.55) from[1] = 0.3 + r() * 0.2;
      put(f, i, from[0], from[1], from[2], BRAND);
      for (let c = 0; c < 3; c++) f.flow[i * 3 + c] = to[c] - from[c];
      f.phase[i] = r();
    } else if (k < 0.7) {
      const v = nodes[Math.floor(r() * nodes.length)];
      put(f, i, ...orb(v.map((c) => c + gaussian(r) * 0.02)), INK);
    } else if (k < 0.82) {
      const [a, b] = edges[Math.floor(r() * edges.length)];
      const t = r();
      const p = nodes[a].map((c, q) => c + (nodes[b][q] - c) * t);
      const l = Math.hypot(...p);
      put(f, i, ...orb(p.map((c) => c / l)), INK);
    } else if (k < 0.93) {
      const v = ideas[Math.floor(r() * ideas.length)];
      const m = 0.035 * Math.cbrt(r());
      const a = r() * 6.2832;
      const c = r() * 2 - 1;
      const q = Math.sqrt(1 - c * c);
      put(f, i, ...orb([v[0] + Math.cos(a) * q * m * 1.6, v[1] + c * m * 1.6, v[2] + Math.sin(a) * q * m * 1.6]), r() < 0.7 ? BRAND : INK);
    } else {
      const [a, b] = links[Math.floor(r() * links.length)];
      const p = orb(ideas[a]);
      const q = orb(ideas[b]);
      put(f, i, ...p, BRAND);
      for (let c = 0; c < 3; c++) f.flow[i * 3 + c] = q[c] - p[c];
      f.phase[i] = r();
    }
  }
  const out = links.flatMap(([a, b]) => [...orb(ideas[a]), ...orb(ideas[b])]);
  if (small) {
    out.push(...edges.flatMap(([a, b]) => [...orb(nodes[a]), ...orb(nodes[b])]));
    if (skin && palms)
      for (let t = 0; t < palms.index.length; t += 3) {
        // Only edges that sit on an outline, so the hands read as a drawing.
        const [a, b] = [palms.index[t] * 3, palms.index[t + 1] * 3];
        if (Math.abs(palms.normal[a + 2]) > 0.42 || skin[a + 1] > (together ? 0.84 : 1.18)) continue;
        out.push(skin[a], skin[a + 1], skin[a + 2], skin[b], skin[b + 1], skin[b + 2]);
      }
  }
  f.lines = new Float32Array(out);
  return f;
}

export const formations: Record<FormationId, (n: number) => Formation> = {
  world,
  distribution,
  threshold,
  network,
  brain,
  cubesA: (n) => cubes(n, false),
  cubesB: (n) => cubes(n, true),
  galaxy,
  reach: (n) => held(n, false),
  hold: (n) => held(n, true),
};

/** The order shapes appear in. The bus addresses them by position. */
export const sequence: FormationId[] = [
  "world",
  "distribution",
  "threshold",
  "network",
  "brain",
  "cubesA",
  "cubesB",
  "galaxy",
  "reach",
  "hold",
];
export const GALAXY = 7;
export const BRAIN = 4;
export const WORLD = 0;
/** Hands apart, then together. */
export const REACH = 8;
export const HOLD = 9;
export const LAST = 9;
/** Shapes that are solid objects may turn freely. Charts drift back to face you. */
export const solid = (i: number) => (i === 0 || i >= 3) && i < REACH;
