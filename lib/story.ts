// Runs what happens between the two hands: which shape is held, how it moves
// into the next one, the strings from every fingertip, and what the visitor
// can do to all of it. Both engines draw what this decides.

import { ACTS, MIND, act } from "./acts";
import { ORB, TIPS } from "./hands";
import { sound } from "./sound";

/** Seconds a shape is held, and seconds to become the next one. */
const REST = 5.4;
const CHANGE = 1.6;
const FIRST = 1.5;
export const STRINGS = TIPS.length;
const PARTS = 22;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smoother = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);

export interface Scene {
  /** From the hands' own axes to pixels. */
  project(x: number, y: number, z: number): number[];
  /** Pointer in pixels, and how far it moved since the last frame. */
  px: number;
  py: number;
  vx: number;
  vy: number;
  still: boolean;
}

export function createStory() {
  let t = 0;
  let clock = 0;
  let running = false;
  let pressed = false;
  let heldFor = 0;
  /** Fall in, then burst out by itself. Set by short clicks and by the first dot. */
  let closing = false;
  let size = 1;
  let grow = 0;
  let wasX = -9999;
  let wasY = -9999;
  const lean = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, vyaw: 0, vpitch: 0, vroll: 0, vx: 0, vy: 0 };
  const shake = new Float32Array(STRINGS);
  const rung = new Float32Array(STRINGS).fill(9);
  let nextNote = 1;

  // Where each string is tied on. The nearest free corner, so none of them cross.
  const knots: [number, number, number][][] = [];
  const tie = (i: number) => {
    if (knots[i]) return knots[i];
    const { tris } = act(i);
    const taken: number[][] = [];
    const out: [number, number, number][] = [];
    for (const [x, y, z] of TIPS) {
      let best = [0, 0, 0];
      let least = 99;
      for (let q = 0; q < tris.length; q += 3) {
        const [a, b, c] = [tris[q] * ORB.r + ORB.x, tris[q + 1] * ORB.r + ORB.y, tris[q + 2] * ORB.r + ORB.z];
        let d = Math.hypot(a - x, b - y, (c - z) * 0.5);
        for (const k of taken) d += Math.max(0, 0.09 - Math.hypot(a - k[0], b - k[1])) * 5;
        if (d < least) [least, best] = [d, [a, b, c]];
      }
      taken.push(best);
      out.push(best as [number, number, number]);
    }
    return (knots[i] = out);
  };

  const tell = (i: number) => dispatchEvent(new CustomEvent("act", { detail: i }));

  return {
    a: 0,
    b: 0,
    mix: 0,
    /** Column-major 4x4. Moves the held shape as one object. */
    at: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    /** 0 is open, 1 is crushed to a dot. */
    squeeze: 0,
    /** 1 just after a bang, then gone. */
    fling: 0,
    power: 0.5,
    /** How far each fingertip is pressed down right now. */
    dips: new Float32Array(STRINGS),
    /** x, y, glow, for both ends of every part of every string. */
    strings: new Float32Array(STRINGS * PARTS * 2 * 3),
    /** How much of the brain model to show. */
    get mind() {
      return ((this.a === MIND ? 1 - this.mix : 0) + (this.b === MIND ? this.mix : 0)) * (1 - this.squeeze);
    },
    /** The brain model turned up, so its corners have moved. */
    retie: () => delete knots[MIND],

    press(on: boolean) {
      if (!running) return;
      if (on) {
        pressed = true;
        heldFor = 0;
        closing = false;
      } else if (pressed) {
        pressed = false;
        closing = true;
        dispatchEvent(new Event("squeezed"));
      }
    },
    /** The press turned into a scroll. Never mind, then. */
    release() {
      pressed = closing = false;
    },
    bang(power: number) {
      this.a = this.b = this.a === ACTS - 1 || this.b === ACTS - 1 ? 1 : Math.max(this.a, this.b) + 1;
      this.mix = 0;
      this.power = power;
      this.fling = 1;
      size = 0.04;
      grow = 6 + power * 9;
      t = 0;
      closing = false;
      heldFor = 0;
      lean.vyaw += (Math.random() < 0.5 ? -1 : 1) * (2 + power * 7);
      shake.fill(4 + power * 10);
      tell(this.a);
      sound.bang(power);
      dispatchEvent(new CustomEvent("bang", { detail: power }));
    },

    step(dt: number, on: boolean, s: Scene) {
      if (on !== running) {
        running = on;
        if (on) tell(this.a);
        else {
          // Waits right here, and carries on when the hands are back in view.
          if (this.mix > 0.5) this.a = this.b;
          else this.b = this.a;
          this.mix = this.squeeze = this.fling = t = heldFor = grow = 0;
          size = 1;
          pressed = closing = false;
        }
      }
      clock += dt;
      const calm = s.still;

      // Which shape.
      if (on && !calm) {
        if (pressed) heldFor += dt;
        const goal = pressed || closing ? 1 : 0;
        this.squeeze += (goal - this.squeeze) * (1 - Math.exp(-dt * (goal ? 7 : 9)));
        if (closing && this.squeeze > 0.93) this.bang(clamp(0.35 + heldFor * 0.45, 0.35, 1.3));
        if (!pressed && !closing) {
          t += dt;
          if (this.mix > 0 || t > (this.a === 0 ? FIRST : REST)) {
            if (this.a === 0 || this.a === ACTS - 1) closing = true;
            else {
              if (this.mix === 0) this.b = this.a + 1;
              const was = this.mix;
              const k = clamp((t - REST) / CHANGE, 0.0001, 1);
              this.mix = smoother(k);
              if (was < 0.5 && this.mix >= 0.5) tell(this.b);
              if (k === 1) {
                this.a = this.b;
                this.mix = t = 0;
              }
            }
          }
        }
      } else if (calm) this.a = this.b = 4;
      this.fling *= Math.exp(-dt * 2.1);
      if (this.squeeze > 0.93 && pressed) size = 1;
      if (this.fling > 0.02) this.squeeze = 0;
      grow += ((1 - size) * 95 - grow * 8) * dt;
      size = Math.max(0.02, size + grow * dt);

      // How it hangs. A spring, so a kick makes it swing.
      const [ox, oy] = s.project(ORB.x, ORB.y, ORB.z);
      const [ex] = s.project(ORB.x + 1, ORB.y, ORB.z);
      const unit = Math.max(1, Math.abs(ex - ox));
      const reach = unit * ORB.r;
      const dx = s.px > -999 ? (s.px - ox) / reach : 0;
      const dy = s.px > -999 ? (s.py - oy) / reach : 0;
      const far = Math.hypot(dx, dy);
      const pull = s.px > -999 ? Math.exp(-((far / 1.9) ** 2)) : 0;
      const wantYaw = Math.sin(clock * 0.55) * 0.24 * (1 - pull) - clamp(dx, -1.3, 1.3) * 0.62 * pull;
      const wantPitch = Math.sin(clock * 0.4 + 1) * 0.12 * (1 - pull) + clamp(dy, -1.3, 1.3) * 0.5 * pull;
      const spring = (v: number, x: number, want: number, k: number, c: number) => v + ((want - x) * k - v * c) * dt;
      lean.vyaw = spring(lean.vyaw, lean.yaw, wantYaw, 26, 3.4);
      lean.vpitch = spring(lean.vpitch, lean.pitch, wantPitch, 30, 4);
      lean.vroll = spring(lean.vroll, lean.roll, Math.sin(clock * 0.5) * 0.06, 34, 3);
      // Curious: it drifts toward the pointer, but the strings only allow so much.
      const tug = far > 0.05 ? (pull * 0.14 * Math.min(1, far)) / far : 0;
      lean.vx = spring(lean.vx, lean.x, dx * tug, 40, 6);
      lean.vy = spring(lean.vy, lean.y, dy * tug + Math.sin(clock * 1.1) * 0.012, 40, 6);
      if (!calm) {
        lean.yaw += lean.vyaw * dt;
        lean.pitch += lean.vpitch * dt;
        lean.roll += lean.vroll * dt;
        lean.x += lean.vx * dt;
        lean.y += lean.vy * dt;
      }

      // Pressure builds: the longer you hold, the harder it trembles.
      const nerves = pressed ? Math.min(1, heldFor / 1.8) * 0.022 : 0;
      const jx = Math.sin(clock * 71) * nerves;
      const jy = Math.cos(clock * 83) * nerves;
      const scale = size * (1 - this.squeeze * 0.965);
      const [cy, sy, cp, sp, cr, sr] = [lean.yaw, lean.pitch, lean.roll].flatMap((v) => [Math.cos(v), Math.sin(v)]);
      const m = this.at;
      const col = (i: number, x: number, y: number, z: number) => {
        const [x1, y1] = [x * cr - y * sr, x * sr + y * cr];
        const [x2, z2] = [x1 * cy + z * sy, z * cy - x1 * sy];
        m[i] = x2 * scale;
        m[i + 1] = (y1 * cp - z2 * sp) * scale;
        m[i + 2] = (y1 * sp + z2 * cp) * scale;
      };
      col(0, 1, 0, 0);
      col(4, 0, 1, 0);
      col(8, 0, 0, 1);
      const o = [ORB.x, ORB.y, ORB.z];
      const move = [lean.x + jx, lean.y + jy, 0];
      for (let c = 0; c < 3; c++) m[12 + c] = o[c] + move[c] - (m[c] * o[0] + m[4 + c] * o[1] + m[8 + c] * o[2]);

      // The strings.
      const from = tie(this.a);
      const to = tie(this.b);
      nextNote -= dt;
      if (nextNote < 0 && on && !calm) {
        // Somebody is always playing.
        nextNote = 0.35 + Math.random() * 0.7;
        const i = Math.floor(Math.random() * STRINGS);
        shake[i] = Math.max(shake[i], 2.4);
        rung[i] = 0;
      }
      const moved = wasX > -999 && s.px > -999 ? Math.hypot(s.px - wasX, s.py - wasY) : 0;
      let v = 0;
      for (let i = 0; i < STRINGS; i++) {
        rung[i] += dt;
        const press = Math.max(0, 1 - rung[i] / 0.45);
        this.dips[i] += ((calm ? 0 : press * press * 0.075 + Math.sin(clock * 1.5 + i * 2.1) * 0.012) - this.dips[i]) * (1 - Math.exp(-dt * 22));
        const [tx, ty, tz] = TIPS[i];
        const [x0, y0] = s.project(tx, ty + this.dips[i], tz - this.dips[i] * 0.3);
        const p = [0, 1, 2].map((c) => from[i][c] + (to[i][c] - from[i][c]) * this.mix);
        const [x1, y1] = s.project(
          m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
          m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
          m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
        );
        const lx = x1 - x0;
        const ly = y1 - y0;
        const long = Math.hypot(lx, ly) || 1;
        // Did the pointer cross it?
        if (on && !calm && moved > 1.5 && moved < 400 && rung[i] > 0.14) {
          const side = (x: number, y: number) => (x - x0) * ly - (y - y0) * lx;
          const [s0, s1] = [side(wasX, wasY), side(s.px, s.py)];
          const k = ((s.px - x0) * lx + (s.py - y0) * ly) / (long * long);
          if (s0 * s1 < 0 && k > 0.02 && k < 0.98) {
            const hard = clamp(moved / Math.max(dt, 0.008) / 900, 0.25, 1.4);
            shake[i] = (s1 > 0 ? -1 : 1) * hard * 11;
            rung[i] = 0;
            lean.vyaw += Math.sign(s.vx) * hard * 1.5;
            lean.vroll += (i < 5 ? -1 : 1) * hard * 0.8;
            lean.vy -= hard * 0.16;
            sound.string(i, hard);
          }
        }
        shake[i] *= Math.exp(-dt * 2.6);
        const swing = shake[i] * Math.cos(clock * (34 + i * 2.3)) * Math.min(1, long / 60);
        const [nx, ny] = [-ly / long, lx / long];
        const beat = (clock * 0.55 + i * 0.37) % 1.6;
        const loud = Math.min(1, Math.abs(shake[i]) / 8);
        const put = (q: number) => {
          const bend = Math.sin(q * Math.PI) * swing;
          this.strings[v++] = x0 + lx * q + nx * bend;
          this.strings[v++] = y0 + ly * q + ny * bend;
          this.strings[v++] = Math.min(1, loud * 0.75 + Math.exp(-(((q - beat) * 9) ** 2)) * 0.9);
        };
        for (let q = 0; q < PARTS; q++) {
          put(q / PARTS);
          put((q + 1) / PARTS);
        }
      }
      wasX = s.px;
      wasY = s.py;
    },
  };
}
