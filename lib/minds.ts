// What the hands are holding never settles on one shape. It is intelligence, so
// it keeps trying new ones: a world, a crystal, two minds in one, a block, a
// heart and a flower. Every shape is a recipe that moves the same glass.
// The GLSL and the TypeScript below say the same thing. Change them together.

export const MINDS = 6;

export const mindGLSL = /* glsl */ `
  uniform float uMindA, uMindB, uMindMix, uMindTurn;
  vec3 mind(vec3 d, float m) {
    if (m < 0.5) return d;
    if (m < 1.5) return d / pow(dot(pow(abs(d), vec3(1.12)), vec3(1.0)), 0.893) * vec3(1.0, 1.24, 1.0);
    if (m < 2.5) {
      float c = 2.0 * d.x * d.x - 1.0;
      return d * sqrt(0.6 * c + sqrt(max(0.0, 0.42 - 0.36 * (1.0 - c * c)))) * 1.02;
    }
    if (m < 3.5) return d / pow(dot(pow(abs(d), vec3(9.0)), vec3(1.0)), 0.1111) * 0.74;
    if (m < 4.5) {
      float a = atan(d.x, -d.y);
      float s = sin(a);
      vec2 h = vec2(16.0 * s * s * s, -(13.0 * cos(a) - 5.0 * cos(2.0 * a) - 2.0 * cos(3.0 * a) - cos(4.0 * a)) - 2.0) / 16.5;
      return vec3(h * pow(length(d.xy), 0.85), d.z * 0.52);
    }
    float around = atan(d.z, d.x);
    float flat1 = 1.0 - d.y * d.y;
    return d * (0.72 + 0.42 * cos(around * 5.0) * flat1 * flat1 + 0.16 * d.y * d.y);
  }
  // Direction in, place on the surface out. It keeps turning, so you see every side.
  vec3 minded(vec3 d) {
    vec3 p = mix(mind(d, uMindA), mind(d, uMindB), uMindMix);
    float c = cos(uMindTurn), s = sin(uMindTurn);
    p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s);
    // Leaning a little, so flat sides never face you square on.
    return vec3(p.x, p.y * 0.956 - p.z * 0.292, p.z * 0.956 + p.y * 0.292);
  }
`;

type P = [number, number, number];
const norm = (d: P, p: number) => (Math.abs(d[0]) ** p + Math.abs(d[1]) ** p + Math.abs(d[2]) ** p) ** (1 / p);

function mind(d: P, m: number): P {
  const [x, y, z] = d;
  const by = (k: number): P => [x * k, y * k, z * k];
  if (m === 0) return [x, y, z];
  if (m === 1) {
    const k = 1 / norm(d, 1.12);
    return [x * k, y * k * 1.24, z * k];
  }
  if (m === 2) {
    const c = 2 * x * x - 1;
    return by(Math.sqrt(0.6 * c + Math.sqrt(Math.max(0, 0.42 - 0.36 * (1 - c * c)))) * 1.02);
  }
  if (m === 3) return by(0.74 / norm(d, 9));
  if (m === 4) {
    const a = Math.atan2(x, -y);
    const k = Math.hypot(x, y) ** 0.85 / 16.5;
    const down = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 2;
    return [16 * Math.sin(a) ** 3 * k, down * k, z * 0.52];
  }
  const f = 1 - y * y;
  return by(0.72 + 0.42 * Math.cos(Math.atan2(z, x) * 5) * f * f + 0.16 * y * y);
}

/** Seconds a shape is held, and how long it takes to become the next one. */
const REST = 3.6;
const CHANGE = 1.7;

export function createMind() {
  let t = 0;
  return {
    a: 0,
    b: 1,
    mix: 0,
    turn: 0,
    /** Only thinks while somebody is looking. */
    step(dt: number, on: boolean) {
      if (!on) {
        t = this.a = this.mix = this.turn = 0;
        this.b = 1;
        return;
      }
      t += dt;
      const k = Math.min(1, Math.max(0, (t - REST) / CHANGE));
      this.mix = k * k * k * (k * (k * 6 - 15) + 10);
      // Hearts are held facing you. Everything else drifts round.
      const facing = this.a === 4 ? 1 - this.mix : this.b === 4 ? this.mix : 0;
      this.turn += dt * 0.42 * (1 - facing);
      if (facing > 0) {
        const home = Math.round(this.turn / 6.28319) * 6.28319;
        this.turn += (home + Math.sin(t * 0.9) * 0.35 - this.turn) * (1 - Math.exp(-dt * 5 * facing));
      }
      if (k === 1) {
        t = 0;
        this.a = this.b;
        this.b = (this.b + 1) % MINDS;
        this.mix = 0;
      }
    },
    at(x: number, y: number, z: number): P {
      const l = Math.hypot(x, y, z) || 1;
      const d: P = [x / l, y / l, z / l];
      const p = mind(d, this.a);
      if (this.mix > 0) {
        const q = mind(d, this.b);
        for (let c = 0; c < 3; c++) p[c] += (q[c] - p[c]) * this.mix;
      }
      const c = Math.cos(this.turn);
      const s = Math.sin(this.turn);
      const u = p[0] * c + p[2] * s;
      const w = p[2] * c - p[0] * s;
      return [u * l, (p[1] * 0.956 - w * 0.292) * l, (w * 0.956 + p[1] * 0.292) * l];
    },
  };
}
