// Two human hands, for the end of every page. One hand is stored, the other is
// its mirror image. Axes match the rest of the site: y runs down, z runs away.

export interface Hands {
  /** Both hands, held together under the world. */
  near: Float32Array;
  /** The same corners with the hands lowered and apart. */
  far: Float32Array;
  normal: Float32Array;
  /** 0 at the wrist, where the hand fades out, to 1 on the palm. */
  cuff: Float32Array;
  index: Uint16Array;
  /** Corners in one hand. The second half is the mirror. */
  half: number;
}

/** Where the held shape floats, and how big it is. Clear of the hands, so nothing touches. */
export const ORB = { x: 0, y: -0.42, z: 0.1, r: 0.43 };
const WRIST = [-0.86, 0.9, 0.05];

export let hands: Hands | null = null;
let loading: Promise<Hands | null> | null = null;

export function loadHands() {
  loading ??= fetch("/models/hands.bin?v=2")
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("no hands"))))
    .then((b) => {
      const [half, faces] = new Uint32Array(b, 0, 2);
      const p = new Int16Array(b, 8, half * 3);
      const n = new Int8Array(b, 8 + half * 6, half * 4);
      const t = new Uint16Array(b, 8 + half * 10, faces * 3);
      const near = new Float32Array(half * 6);
      const far = new Float32Array(half * 6);
      const normal = new Float32Array(half * 6);
      const index = new Uint16Array(faces * 6);
      // From the wrist toward the middle of the hand.
      const mid = [0, 1, 2].map((k) => p.reduce((sum, v, i) => (i % 3 === k ? sum + v : sum), 0));
      const long = Math.hypot(...mid);
      const cuff = new Float32Array(half * 2);
      const lean = -0.3;
      const c = Math.cos(lean);
      const s = Math.sin(lean);
      for (let i = 0; i < half; i++) {
        const [x, y, z] = [0, 1, 2].map((k) => p[i * 3 + k] / 16000);
        const a = [x + WRIST[0], y + WRIST[1], z + WRIST[2]];
        const o = [x * c - y * s + WRIST[0] - 0.3, x * s + y * c + WRIST[1] + 0.4, z + 0.1];
        const up = (x * mid[0] + y * mid[1] + z * mid[2]) / long;
        cuff[i] = cuff[i + half] = Math.min(1, Math.max(0, (up + 0.12) / 0.4)) ** 1.6;
        for (const [side, at] of [[1, i], [-1, i + half]]) {
          near.set([a[0] * side, a[1], a[2]], at * 3);
          far.set([o[0] * side, o[1], o[2]], at * 3);
          normal.set([(n[i * 4] / 127) * side, n[i * 4 + 1] / 127, n[i * 4 + 2] / 127], at * 3);
        }
      }
      for (let i = 0; i < faces * 3; i += 3) {
        index.set([t[i], t[i + 1], t[i + 2]], i);
        index.set([t[i] + half, t[i + 2] + half, t[i + 1] + half], faces * 3 + i);
      }
      hands = { near, far, normal, cuff, index, half };
      return hands;
    })
    .catch(() => {
      // A bad connection today is not a reason to give up. The next call tries again.
      loading = null;
      return null;
    });
  return loading;
}

/** The ten fingertips while the hands are together. Thumb to little finger, left then right. */
export const TIPS = [-1, 1].flatMap((side) =>
  [
    [0.025, -0.798, 0.304],
    [0.326, -0.759, 0.662],
    [0.499, -0.643, 0.637],
    [0.615, -0.463, 0.496],
    [0.65, -0.292, 0.371],
  ].map(([x, y, z]): [number, number, number] => [-(x + WRIST[0]) * side, y + WRIST[1], z + WRIST[2]]),
);
