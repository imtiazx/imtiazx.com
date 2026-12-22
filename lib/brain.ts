// A real human brain surface, stored as 26,000 triangles in public/models.
// See CREDITS in README.md for where it comes from.

export interface Brain {
  position: Int16Array; // x, y, z, scaled by 28,000
  normal: Int8Array;
  /** How deep in a fold each corner sits. Positive is a groove. */
  groove: Int8Array;
  index: Uint16Array;
  /** Corners from here on belong to the cerebellum and stem. */
  low: number;
}
export const BRAIN_UNIT = 28000;

export let brain: Brain | null = null;
let loading: Promise<Brain | null> | null = null;

export function loadBrain() {
  loading ??= fetch("/models/brain.bin")
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("no brain"))))
    .then((b) => {
      const [points, faces, low] = new Uint32Array(b, 0, 3);
      const at = 16 + points * 6;
      const groove = at + points * 3;
      const end = groove + points;
      brain = {
        position: new Int16Array(b, 16, points * 3),
        normal: new Int8Array(b, at, points * 3),
        groove: new Int8Array(b, groove, points),
        index: new Uint16Array(b, end + ((4 - (end % 4)) % 4), faces * 3),
        low,
      };
      return brain;
    })
    .catch(() => null);
  return loading;
}
