// Two human hands, for the end of every page. One hand is stored, the other is
// its mirror image. Axes match the rest of the site: y runs down, z runs away.

export interface Hands {
  /** Both hands, held together under the world. */
  near: Float32Array;
  /** The same corners with the hands lowered and apart. */
  far: Float32Array;
  normal: Float32Array;
  index: Uint16Array;
  /** Corners in one hand. The second half is the mirror. */
  half: number;
}

/** Where the held world sits, and how big it is. */
export const ORB = { x: 0, y: -0.33, z: 0.1, r: 0.47 };
const WRIST = [-0.42, 0.78, 0];

export let hands: Hands | null = null;
let loading: Promise<Hands | null> | null = null;

export function loadHands() {
  loading ??= fetch("/models/hands.bin")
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
      const lean = -0.42;
      const c = Math.cos(lean);
      const s = Math.sin(lean);
      for (let i = 0; i < half; i++) {
        const [x, y, z] = [0, 1, 2].map((k) => p[i * 3 + k] / 16000);
        const a = [x + WRIST[0], y + WRIST[1], z + WRIST[2]];
        const o = [x * c - y * s + WRIST[0] - 0.42, x * s + y * c + WRIST[1] + 0.34, z + 0.1];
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
      hands = { near, far, normal, index, half };
      return hands;
    })
    .catch(() => null);
  return loading;
}
