// A tiny shared state between the page and the point engine behind it.
// Sections write what they want. The engine eases toward it every frame.

import { GALAXY } from "@/lib/formations";

export interface Place {
  /** Center and half-size of the shape, as fractions of the viewport. */
  (w: number, h: number): { x: number; y: number; scale: number };
}

export const places = {
  side: ((w, h) =>
    w >= 900
      ? { x: w * 0.755, y: h * 0.5, scale: Math.min(w * 0.182, h * 0.36) }
      : { x: w * 0.5, y: 60 + h * 0.19, scale: Math.min(w * 0.36, h * 0.17) }) as Place,
  /** The opening. A little larger, since it carries its own orbits. */
  hero: ((w, h) =>
    w >= 900
      ? { x: w * 0.735, y: h * 0.51, scale: Math.min(w * 0.187, h * 0.335) }
      : { x: w * 0.5, y: 64 + h * 0.225, scale: Math.min(w * 0.31, h * 0.165) }) as Place,
  /** Filling the screen. */
  wide: ((w, h) => ({ x: w * 0.5, y: h * 0.42, scale: Math.max(w * 0.42, h * 0.46) })) as Place,
  /** Far behind the text, sinking into a corner. */
  sky: ((w, h) => ({ x: w * 0.86, y: h * 0.82, scale: Math.max(w * 0.58, h * 0.5) })) as Place,
};
/** How strongly the galaxy shows behind text. Kept low so words stay easy to read. */
export const BEHIND = 0.17;

export const bus = {
  shape: GALAXY as number,
  place: places.sky as Place,
  /** Set to 1 to blow everything apart. The engine reads it once and resets it. */
  mess: 0,
  /** 1 is the star of the page, lower sits back behind text. */
  presence: BEHIND as number,
  /** True while the visitor may grab the shape. */
  grab: false,
  warp: 0,
  points: 0,
  fps: 0,
};

export type Bus = typeof bus;

/** Set by whichever engine is running. */
export const hooks = {
  respell: () => {},
  project: null as null | ((x: number, y: number, z: number) => [number, number, number]),
};
export const respell = () => hooks.respell();
