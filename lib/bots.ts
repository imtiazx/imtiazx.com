// The puzzle's agents, modelled in three.js. No model files: every part is a
// sphere, a capsule or a patch bent around one.

import {
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  OrthographicCamera,
  PMREMGenerator,
  RingGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Bot } from "./bot2d";

/** A rounded patch that hugs a ball, used for the face. */
function patch(wide: number, high: number, radius: number): BufferGeometry {
  const g = new RingGeometry(0.0001, 1, 72, 12);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const m = Math.hypot(x, y) || 1;
    const c = x / m;
    const s = y / m;
    // A squircle reads as a screen. A plain ellipse reads as a mouth.
    const q = m / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4);
    const u = c * q * wide;
    const v = s * q * high;
    const d = [Math.sin(u) * Math.cos(v), Math.sin(v), Math.cos(u) * Math.cos(v)];
    p.setXYZ(i, d[0] * radius, d[1] * radius, d[2] * radius);
    n.setXYZ(i, d[0], d[1], d[2]);
  }
  return g;
}

export function createBots(box: HTMLElement, count: number) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  box.replaceChildren(renderer.domElement);
  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 0, -1, -2000, 2000);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  const sun = new DirectionalLight(0xfff0dd, 2.1);
  sun.position.set(-0.5, 1, 0.9);
  const rim = new DirectionalLight(0xff7a2e, 2.4);
  rim.position.set(0.9, -0.5, -0.35);
  scene.add(sun, rim);

  const ball = new SphereGeometry(1, 56, 40);
  const face = patch(0.86, 0.52, 1.012);
  const eye = new CapsuleGeometry(0.09, 0.13, 6, 16);
  const bar = new CapsuleGeometry(0.05, 0.25, 6, 12);
  const wire = new CylinderGeometry(0.028, 0.038, 0.34, 12).translate(0, 0.17, 0);
  const bulb = new SphereGeometry(0.095, 20, 16);
  const ear = new CylinderGeometry(0.24, 0.27, 0.16, 32).rotateZ(Math.PI / 2);
  const ringG = new TorusGeometry(0.99, 0.035, 12, 72).rotateX(Math.PI / 2);
  const dark = new MeshPhysicalMaterial({ color: 0x140806, roughness: 0.42, envMapIntensity: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const accent = new MeshPhysicalMaterial({ color: 0xff6a1f, roughness: 0.34, clearcoat: 0.8 });
  const metal = new MeshPhysicalMaterial({ color: 0x9c8478, roughness: 0.28, metalness: 0.9 });
  const lit = new Color(0xffefd2);
  const angry = new Color(0xff4a1c);
  const shell = new Color(0xfff1e6);
  const shellBad = new Color(0xff8240);

  const models = Array.from({ length: count }, (_, i) => {
    const group = new Group();
    const head = new Group();
    const paint = new MeshPhysicalMaterial({ color: shell, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
    const glow = new MeshBasicMaterial({ color: lit, toneMapped: false });
    const body = new Mesh(ball, paint);
    body.scale.y = 0.95;
    head.add(body, new Mesh(face, dark));
    const eyes: Mesh[] = [];
    const crosses: Group[] = [];
    for (const s of [-1, 1]) {
      const e = new Mesh(eye, glow);
      e.position.set(s * 0.29, 0.02, 0.985);
      e.rotation.y = s * 0.29;
      e.scale.z = 0.25;
      const c = new Group();
      for (const t of [-1, 1]) {
        const b = new Mesh(bar, glow);
        b.rotation.z = (t * Math.PI) / 4;
        b.scale.z = 0.4;
        c.add(b);
      }
      c.position.copy(e.position);
      c.rotation.y = s * 0.29;
      eyes.push(e);
      crosses.push(c);
      head.add(e, c);
    }
    // Same family, different hats, so nobody is mistaken for Gus.
    const wires: Group[] = [];
    const spots = [[0], [-0.42, 0.42], [0.36], [], [0], [-0.3, 0, 0.3], []][i % 7];
    for (const a of spots) {
      const g = new Group();
      g.add(new Mesh(wire, metal));
      const b = new Mesh(bulb, accent);
      b.position.y = 0.38;
      g.add(b);
      g.position.set(Math.sin(a) * 0.93, Math.cos(a) * 0.9, 0);
      g.userData.lean = -a;
      wires.push(g);
      head.add(g);
    }
    if ([0, 3, 5].includes(i % 7)) {
      for (const s of [-1, 1]) {
        const e = new Mesh(ear, accent);
        e.position.x = s * 1.0;
        head.add(e);
      }
    }
    if ([3, 6].includes(i % 7)) {
      const r = new Mesh(ringG, accent);
      r.scale.setScalar(0.83);
      r.position.y = 0.52;
      head.add(r);
      if (i % 7 === 6) {
        const r2 = r.clone();
        r2.scale.setScalar(0.56);
        r2.position.y = 0.79;
        head.add(r2);
      }
    }
    group.add(head);
    scene.add(group);
    return { group, head, paint, glow, eyes, crosses, wires, lean: 0, leanV: 0 };
  });

  let was = 0;
  return {
    resize(w: number, h: number) {
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      camera.right = w;
      camera.bottom = -h;
      camera.updateProjectionMatrix();
    },
    draw(bots: Bot[], clock: number) {
      const dt = Math.min(0.033, Math.max(0, clock - was));
      was = clock;
      bots.forEach((b, i) => {
        const m = models[i];
        const shake = b.bad * (Math.sin(clock * 31 + i) > 0.55 ? 3 : 0.6) * (dt ? 1 : 0);
        m.group.position.set(b.x + shake, -(b.y - b.hop), 0);
        // Squash along the way when thrown.
        const speed = Math.min(0.22, Math.hypot(b.vx, b.vy) / 6000);
        m.group.scale.set(b.r * (1 - speed * 0.5), b.r * (1 - speed * 0.5), b.r);
        m.head.rotation.set(b.lookY * 0.42 + b.vy * 0.0004, b.lookX * 0.62, -b.vx * 0.0006 + b.bad * 0.16 * (i % 2 ? 1 : -1));
        m.leanV += ((-b.vx * 0.0011 - m.lean) * 130 - m.leanV * 5) * dt;
        m.lean += m.leanV * dt;
        for (const g of m.wires) g.rotation.z = g.userData.lean + m.lean;
        m.paint.color.copy(shell).lerp(shellBad, b.bad);
        m.glow.color.copy(lit).lerp(angry, b.bad);
        const broken = b.bad > 0.5;
        m.eyes.forEach((e) => {
          e.visible = !broken;
          e.scale.y = b.shut ? 0.12 : 1;
        });
        m.crosses.forEach((c) => (c.visible = broken));
      });
      renderer.render(scene, camera);
    },
    destroy() {
      for (const g of [ball, face, eye, bar, wire, bulb, ear, ringG]) g.dispose();
      for (const m of models) {
        m.paint.dispose();
        m.glow.dispose();
      }
      for (const m of [dark, accent, metal]) m.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
