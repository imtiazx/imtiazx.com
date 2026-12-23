// Optional sound, made in the browser. No audio files, and silent until asked.

const CHORDS = [
  [110, 164.81, 220, 277.18],
  [98, 146.83, 220, 246.94],
  [123.47, 185, 246.94, 293.66],
  [82.41, 164.81, 207.65, 246.94],
  [92.5, 138.59, 220, 277.18],
  [110, 164.81, 246.94, 329.63],
];

let ctx: AudioContext | null = null;
let master: GainNode;
let echo: DelayNode;
let voices: OscillatorNode[] = [];
let on = false;

function build() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  echo = ctx.createDelay(1);
  echo.delayTime.value = 0.38;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.42;
  echo.connect(feedback).connect(echo);
  echo.connect(master);
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 520;
  low.connect(master);
  low.connect(echo);
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = 0.07;
  depth.gain.value = 260;
  lfo.connect(depth).connect(low.frequency);
  lfo.start();
  voices = CHORDS[0].flatMap((f, i) =>
    [-4, 4].map((cents) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = i ? "triangle" : "sine";
      o.frequency.value = f;
      o.detune.value = cents;
      g.gain.value = i ? 0.05 : 0.09;
      o.connect(g).connect(low);
      o.start();
      return o;
    }),
  );
}

function pluck(freq: number, length = 0.9, level = 0.14) {
  if (!on || !ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g);
  g.connect(master);
  g.connect(echo);
  o.start(t);
  o.stop(t + length);
}

export const sound = {
  toggle() {
    if (!ctx) build();
    on = !on;
    if (on) dispatchEvent(new Event("music"));
    void ctx!.resume();
    master.gain.cancelScheduledValues(ctx!.currentTime);
    master.gain.setTargetAtTime(on ? 0.55 : 0, ctx!.currentTime, on ? 0.6 : 0.12);
    if (!on) setTimeout(() => !on && ctx?.suspend(), 900);
    return on;
  },
  /** Quiet, for when a film brings its own music. */
  hush() {
    if (!on) return;
    sound.toggle();
    dispatchEvent(new Event("hush"));
  },
  step(i: number) {
    if (!on || !ctx) return;
    const chord = CHORDS[i % CHORDS.length];
    voices.forEach((v, k) => v.frequency.setTargetAtTime(chord[k >> 1], ctx!.currentTime, 0.35));
    pluck(chord[3] * 2);
  },
  /** Ten strings, ten notes that can't clash. */
  string: (i: number, hard = 1) => pluck([220, 277.18, 329.63, 369.99, 440, 880, 739.99, 659.26, 554.37, 493.88][i], 1.3, 0.05 + hard * 0.08),
  bang(power: number) {
    pluck(55, 1.6, 0.3 * Math.min(1, power + 0.3));
    [110, 164.81, 220, 329.63, 440].forEach((f, i) => setTimeout(() => pluck(f, 1.2, 0.07 * power + 0.03), i * 45));
  },
  tap: () => pluck(659.26, 0.4, 0.09),
  right: () => [523.25, 659.26, 783.99, 1046.5].forEach((f, i) => setTimeout(() => pluck(f), i * 110)),
  mess: () => Array.from({ length: 14 }, (_, i) => setTimeout(() => pluck(180 + Math.random() * 900, 0.5, 0.08), i * i * 9)),
  wrong: () => pluck(138.59, 0.6, 0.22),
};
