import { BRAIN_UNIT, brain as anatomy } from "./brain";

// Shapes for the point field. Every shape describes the same N points, so the
// field can glide from any one to the next. Coordinates are roughly -1..1.

export type FormationId =
  | "prompt"
  | "distribution"
  | "threshold"
  | "network"
  | "brain"
  | "cubesA"
  | "cubesB"
  | "galaxy"
  | "word";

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
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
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

/** Fills `out` with spots inside some text, drawn off screen and sampled. Units are arbitrary. */
function letters(lines: string[], r: () => number, count: number) {
  const size = 96;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const font = `700 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.font = font;
  const width = Math.max(...lines.map((l) => ctx.measureText(l).width), size);
  c.width = Math.ceil(width) + 8;
  c.height = Math.ceil(lines.length * size * 1.12) + 8;
  ctx.font = font;
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  lines.forEach((l, i) => ctx.fillText(l, c.width / 2, 8 + i * size * 1.12));
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  const on: number[] = [];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 120) on.push(i >> 2);
  const out = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const k = on.length ? on[Math.floor(r() * on.length)] : 0;
    out[i * 2] = (k % c.width) + r() - c.width / 2;
    out[i * 2 + 1] = Math.floor(k / c.width) + r() - c.height / 2;
  }
  return { out, width: c.width, height: c.height };
}

/** A terminal window, waiting for you. Frame, title bar, prompt and cursor, with real depth. */
function prompt(n: number): Formation {
  const f = blank(n);
  const r = rng(11);
  const W = 1.16;
  const H = 0.86;
  const bar = -H + 0.24;
  const round = 0.15;
  const deep = 0.15;
  /** A walk around the rounded frame. */
  const edge = (t: number): [number, number] => {
    const a = W - round;
    const b = H - round;
    const arc = (Math.PI / 2) * round;
    let d = t * (4 * a + 4 * b + 4 * arc);
    for (const [cx, cy, dx, dy, from] of [
      [a, -b, 0, 1, 0],
      [a, b, -1, 0, 1],
      [-a, b, 0, -1, 2],
      [-a, -b, 1, 0, 3],
    ]) {
      const run = dx ? 2 * a : 2 * b;
      const ox = dy ? Math.sign(cx) * round : 0;
      const oy = dx ? Math.sign(cy) * round : 0;
      if (d < run) return [cx + ox + dx * d, cy + oy + dy * d];
      d -= run;
      if (d < arc) {
        const g = (from * Math.PI) / 2 + d / round;
        const ex = [a, -a, -a, a][from];
        const ey = [b, b, -b, -b][from];
        return [ex + Math.cos(g) * round, ey + Math.sin(g) * round];
      }
      d -= arc;
    }
    return [a, -H];
  };
  const stroke = (ax: number, ay: number, bx: number, by: number, w: number, i: number, tone: number) => {
    const t = r();
    const len = Math.hypot(bx - ax, by - ay);
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    // Most points sit on the surface, so the solid reads clearly from any angle.
    const face = r();
    const side = face < 0.4 ? (r() < 0.5 ? -w : w) : (r() * 2 - 1) * w;
    const z = face < 0.4 ? (r() * 2 - 1) * 0.12 : r() < 0.3 ? 0.12 : -0.12;
    put(f, i, ax + (bx - ax) * t + nx * side, ay + (by - ay) * t + ny * side, z - 0.16, tone);
  };
  // With few points to spend, plain lines draw the window and the points go to the prompt.
  const thrifty = n < 9000;
  if (thrifty) {
    const out: number[] = [-W, bar, -deep, W, bar, -deep];
    for (const z of [-deep, deep])
      for (let q = 0; q < 72; q++) out.push(...edge(q / 72), z, ...edge(((q + 1) % 72) / 72), z);
    f.lines = new Float32Array(out);
  }
  const title = n > 9000 ? letters(["imtiaz: ~"], r, Math.floor(n * 0.03)) : null;
  let used = 0;
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.3 && !(thrifty && r() < 0.7)) {
      const [x, y] = edge(r());
      const g = r() * 6.2832;
      const thin = 0.013;
      const face = r();
      put(f, i, x + Math.cos(g) * thin, y + Math.sin(g) * thin, face < 0.42 ? -deep : face < 0.7 ? deep : (r() * 2 - 1) * deep);
    } else if (k > 0.3 && k < 0.35) put(f, i, (r() * 2 - 1) * W, bar + (r() - 0.5) * 0.014, -deep);
    else if (k > 0.35 && k < 0.4) {
      const q = Math.sqrt(r()) * 0.052;
      const g = r() * 6.2832;
      const which = Math.floor(r() * 3);
      put(f, i, -W + 0.17 + which * 0.15 + Math.cos(g) * q, -H + 0.125 + Math.sin(g) * q, -deep - 0.02, INK);
    } else if (k > 0.4 && k < 0.45) put(f, i, (r() * 2 - 1) * W * 0.98, bar + r() * (H - bar) * 0.98, deep, FAINT);
    else if (title && used < title.out.length / 2) {
      const s = 0.105 / 96;
      put(f, i, title.out[used * 2] * s, -H + 0.12 + title.out[used * 2 + 1] * s, -deep - 0.01, INK);
      used++;
    } else if (k < 0.63) stroke(-0.76, -0.36, -0.17, 0.115, 0.08, i, INK);
    else if (k < 0.81) stroke(-0.17, 0.045, -0.76, 0.52, 0.08, i, INK);
    else stroke(0.04, 0.5, 0.6, 0.5, 0.08, i, BRAND);
  }
  return f;
}

/** Whatever the visitor typed, spelled in dots. */
let spelled = "hello";
export function setWord(text: string) {
  spelled = text;
}
function word(n: number): Formation {
  const f = blank(n);
  const r = rng(1984);
  // Break long text into the fewest lines that keep it readable.
  const lines: string[] = [];
  for (const w of spelled.split(/\s+/).filter(Boolean)) {
    const end = lines.length - 1;
    if (end >= 0 && (lines[end] + " " + w).length <= 9) lines[end] += ` ${w}`;
    else lines.push(w);
  }
  lines[lines.length - 1] += "_";
  const { out, width, height } = letters(lines, r, n);
  const s = Math.min(2.35 / width, 1.75 / height);
  // The cursor is the last glyph, so it is wherever the final underscore landed.
  const last = lines[lines.length - 1].length;
  const cell = 96 * 0.6;
  const cx = (last * cell) / 2 - cell;
  const cy = height / 2 - 96 * 1.12;
  for (let i = 0; i < n; i++) {
    const x = out[i * 2];
    const y = out[i * 2 + 1];
    const z = r() < 0.7 ? -0.1 : (r() * 2 - 1) * 0.1;
    put(f, i, x * s, y * s, z, x > cx && y > cy + 60 ? BRAND : INK);
  }
  return f;
}

/** Stacks points into columns, the way a dot histogram is drawn. */
function stack(f: Formation, xs: number[], tones: number[], floor: number, height: number, bins: number) {
  const counts = new Array<number>(bins).fill(0);
  const slot = xs.map((x) => Math.min(bins - 1, Math.max(0, Math.floor(((x + 1.15) / 2.3) * bins))));
  slot.forEach((s) => counts[s]++);
  const max = Math.max(...counts);
  const step = Math.min(height / max, 0.05);
  const depth = xs.length > 4000 ? 0.34 : 0.16;
  const fill = new Array<number>(bins).fill(0);
  const r = rng(5);
  // Random heights inside each column, so drawing fewer points thins it evenly.
  xs.forEach((_, i) => {
    const s = slot[i];
    const level = xs.length > 4000 ? r() * counts[s] : fill[s]++;
    const wide = xs.length > 4000 ? (r() - 0.5) * 0.74 : 0;
    put(f, i, ((s + 0.5 + wide) / bins) * 2.3 - 1.15, floor - level * step, (r() - 0.5) * depth, tones[i]);
  });
}

const binsFor = (n: number) => Math.min(84, Math.round(Math.sqrt(n) * 1.25));

function distribution(n: number): Formation {
  const f = blank(n, [-1.2, 0.72, 0, 1.2, 0.72, 0]);
  const r = rng(21);
  const z = Array.from({ length: n }, () => gaussian(r));
  stack(f, z.map((v) => v * 0.4), z.map((v) => (Math.abs(v) > 1.96 ? BRAND : INK)), 0.68, 1.5, binsFor(n));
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
  stack(f, xs, tones, 0.68, 1.35, binsFor(n));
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

export const formations: Record<FormationId, (n: number) => Formation> = {
  prompt,
  distribution,
  threshold,
  network,
  brain,
  cubesA: (n) => cubes(n, false),
  cubesB: (n) => cubes(n, true),
  galaxy,
  word,
};

/** The order shapes appear in. The bus addresses them by position. */
export const sequence: FormationId[] = [
  "prompt",
  "distribution",
  "threshold",
  "network",
  "brain",
  "cubesA",
  "cubesB",
  "galaxy",
  "prompt",
  "word",
];
export const GALAXY = 7;
export const BRAIN = 4;
export const FINALE = 8;
export const WORD = 9;
/** Shapes that are solid objects may turn freely. Charts drift back to face you. */
export const solid = (i: number) => (i === 0 || i >= 3) && i !== WORD;
export const blinks = (i: number) => i === 0 || i === FINALE || i === WORD;
