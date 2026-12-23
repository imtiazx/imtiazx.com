export interface Engine {
  points(): number;
  recolor(): void;
  /** Pointer in canvas pixels. Pass a large negative x when it leaves. */
  pointer(x: number, y: number): void;
  hold(on: boolean): void;
  /** Held down, let go, or null when it turned into a scroll. */
  press(on: boolean | null): void;
  drag(dx: number, dy: number, dt: number): void;
  /** A click. Says what it broke: the world, or something smaller. */
  pulse(x: number, y: number): "world" | "body" | "";
  /** Distance from the middle of the shape, where 1 is its edge. */
  distance(x: number, y: number): number;
  destroy(): void;
}
