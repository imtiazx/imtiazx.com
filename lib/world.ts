// The opening shape: a glass world of connected ideas. It gets built, it
// cracks, it bursts open, and it gets built again, a little like the job.

export interface World {
  /** Corners of the shell, without repeats. */
  nodes: number[][];
  edges: [number, number][];
  /** Three corners per face, nine numbers each. */
  faces: Float32Array;
}

/** An icosahedron with each side cut into `cut` parts, blown up into a ball. */
export function ball(cut: number) {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t],
    [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];
  const sides = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4],
    [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8],
    [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const out: number[] = [];
  for (const [a, b, c] of sides) {
    const at = (i: number, j: number) => {
      const p = [0, 1, 2].map((k) => v[a][k] + ((v[b][k] - v[a][k]) * i + (v[c][k] - v[b][k]) * j) / cut);
      const l = Math.hypot(...p);
      const [x, y, z] = p.map((n) => n / l);
      // Tipped over a little, so no seam ever faces the visitor head on.
      const u = x * 0.921 - y * 0.389;
      const w = x * 0.389 + y * 0.921;
      return [u, w * 0.878 - z * 0.479, w * 0.479 + z * 0.878];
    };
    for (let i = 0; i < cut; i++)
      for (let j = 0; j <= i; j++) {
        out.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1));
        if (j < i) out.push(...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
      }
  }
  return new Float32Array(out);
}

let made: World | null = null;
export function world(): World {
  if (made) return made;
  const p = ball(4);
  const nodes: number[][] = [];
  const known = new Map<string, number>();
  const id = (i: number) => {
    const v = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    const key = v.map((n) => Math.round(n * 1000)).join();
    let k = known.get(key);
    if (k === undefined) known.set(key, (k = nodes.push(v) - 1));
    return k;
  };
  const edges = new Map<number, [number, number]>();
  for (let i = 0; i < p.length / 3; i += 3) {
    const c = [id(i), id(i + 1), id(i + 2)];
    for (let k = 0; k < 3; k++) {
      const a = Math.min(c[k], c[(k + 1) % 3]);
      const b = Math.max(c[k], c[(k + 1) % 3]);
      edges.set(a * 4096 + b, [a, b]);
    }
  }
  made = { nodes, edges: [...edges.values()], faces: Float32Array.from(p) };
  return made;
}

/** Seconds: whole, straining, burst, drifting open, rebuilding. */
const WHOLE = 5.6;
/** In good hands it stays whole for much longer. */
const HELD = 13;
const STRAIN = 1;
const OPEN = 0.95;
const DRIFT = 1.5;
const MEND = 2.3;

/** Runs the build and break cycle. `burst` is 0 when whole and 1 when fully open. */
export function createCycle() {
  let t = -1.6;
  let calm = false;
  const hit = [0, 0, -1];
  const aim = () => {
    // Always crack somewhere on the side that faces the visitor.
    const a = Math.random() * 6.283;
    const s = 0.35 + Math.random() * 0.4;
    hit[0] = Math.cos(a) * s;
    hit[1] = Math.sin(a) * s;
    hit[2] = -Math.sqrt(1 - s * s);
  };
  aim();
  return {
    /** Where it cracks, in screen axes. */
    hit,
    burst: 0,
    strain: 0,
    /** Skip straight to the breaking part. */
    now() {
      const open = (calm ? HELD : WHOLE) + STRAIN;
      if (t < open) t = open - 0.05;
    },
    /** Hands take over: start in pieces, then put it back together. Or let go again. */
    hold(on: boolean) {
      if (calm === on) return;
      calm = on;
      t = on ? HELD + STRAIN + OPEN + DRIFT * 0.6 : -0.8;
    },
    step(dt: number, on: boolean) {
      const whole = calm ? HELD : WHOLE;
      const was = t;
      if (on || t > whole) t += dt;
      else t = Math.min(t, 0);
      const open = whole + STRAIN;
      if (was < whole && t >= whole) aim();
      if (was < open && t >= open && on && !calm) dispatchEvent(new Event("burst"));
      const a = t - open;
      if (a < 0) this.burst = 0;
      else if (a < OPEN) this.burst = 1 - (1 - a / OPEN) ** 4;
      else if (a < OPEN + DRIFT) this.burst = 1;
      else if (a < OPEN + DRIFT + MEND) {
        const k = (a - OPEN - DRIFT) / MEND;
        this.burst = 1 - k * k * k * (k * (k * 6 - 15) + 10);
      } else {
        this.burst = 0;
        t = 0;
      }
      this.strain = a < 0 ? Math.max(0, 1 + a / STRAIN) : Math.max(0, 1 - a / 1.6);
    },
  };
}

/** How far a piece in direction `d` has flown, for a crack that starts at `hit`. */
export const flown = (burst: number, hit: number[], x: number, y: number, z: number) => {
  const d = 1 - (x * hit[0] + y * hit[1] + z * hit[2]);
  const k = Math.min(1, Math.max(0, burst * 1.55 - d * 0.275));
  return k * k * (3 - 2 * k);
};
