export interface Engine {
  points(): number;
  recolor(): void;
  /** Pointer in canvas pixels. Pass a large negative x when it leaves. */
  pointer(x: number, y: number): void;
  hold(on: boolean): void;
  drag(dx: number, dy: number, dt: number): void;
  /** Forget the drawn word, so the next one is built fresh. */
  respell(): void;
  pulse(x: number, y: number): void;
  /** Distance from the middle of the shape, where 1 is its edge. */
  distance(x: number, y: number): number;
  destroy(): void;
}
