import { bus } from "./bus";

/**
 * Decides which two shapes to show and how far between them. Scrolling slides
 * along the sequence. Asking for a shape by name hops straight to it.
 */
export function createRoute() {
  let shown = bus.shape;
  let hop: { a: number; b: number; t: number } | null = null;
  return {
    /** Where the show is right now, counting a hop as its nearer end. */
    near: () => (hop ? (hop.t > 0.5 ? hop.b : hop.a) : Math.round(shown)),
    /** 1 while resting on a shape, 0 halfway between two. */
    rest: () => Math.max(0, 1 - Math.abs(hop ? (hop.t > 0.5 ? 1 - hop.t : hop.t) : shown - Math.round(shown)) * 3),
    step(dt: number, still: boolean, last: number): { a: number; b: number; mix: number } {
      const want = bus.guest ?? bus.shape;
      if (hop) {
        const settled = Math.round(want) === hop.b;
        // A change of mind mid-hop finishes the current one quickly first.
        hop.t = still ? 1 : Math.min(1, hop.t + (dt / 1.25) * (settled ? 1 : 2.6));
        if (hop.t === 1) {
          shown = hop.b;
          if (bus.guest === null || !settled) hop = null;
        }
        if (hop) return { a: hop.a, b: hop.b, mix: hop.t };
      }
      if (Math.abs(want - shown) > 1.4) {
        hop = { a: Math.round(shown), b: Math.round(want), t: 0 };
        return { a: hop.a, b: hop.b, mix: 0 };
      }
      shown += (want - shown) * (still ? 1 : 1 - Math.exp(-dt * 6));
      if (Math.abs(want - shown) < 0.0005) shown = want;
      const at = Math.min(last - 0.0001, Math.max(0, shown));
      const a = Math.floor(at);
      return { a, b: a + 1, mix: at - a };
    },
    /** Replays the arrival at the current guest, for a new word. */
    again(from: number, to: number) {
      hop = { a: from, b: to, t: 0 };
    },
  };
}
