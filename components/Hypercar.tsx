"use client";

import { useEffect, useRef, useState } from "react";
import { hasGPU } from "@/lib/gpu";

type Focus = "all" | "chassis" | "power" | "doors";
const views: { id: Focus; label: string; note: string }[] = [
  { id: "all", label: "Whole car", note: "Drag it around. The slider takes it apart, which is cheaper than a crash." },
  { id: "chassis", label: "Brakes and wheels", note: "One squeal, a hundred descriptions. They all belong to the same part." },
  { id: "power", label: "Powertrain", note: "Battery, motors and gearbox. Where the expensive noises come from." },
  { id: "doors", label: "Doors", note: "They open upward, because the car is fictional and so is the budget." },
];
const LAYERS = ["body", "doorL", "doorR", "chassis", "power", "cabin"] as const;

/** The car from TorqueLens itself, exported layer by layer and drawn with three.js. */
export function Hypercar() {
  const box = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<Focus>("all");
  const [apart, setApart] = useState(0);
  const [plain, setPlain] = useState(false);
  const want = useRef({ focus, apart });
  want.current = { focus, apart };

  useEffect(() => {
    const el = box.current!;
    let stop = () => {};
    let gone = false;

    const start = async () => {
      if (!hasGPU()) return setPlain(true);
      const [T, data] = await Promise.all([
        import("three"),
        fetch("/models/hypercar.bin").then((r) => r.arrayBuffer()),
      ]);
      if (gone) return;
      const canvas = document.createElement("canvas");
      let gl: import("three").WebGLRenderer;
      try {
        gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
      } catch {
        setPlain(true);
        return;
      }
      el.prepend(canvas);
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

      // File layout: 4 counts per layer, then its line points, line index,
      // surface points and surface index.
      const head = new Uint32Array(data, 0, LAYERS.length * 4);
      let at = head.byteLength;
      const take = <A extends Int16Array | Uint16Array>(Kind: new (b: ArrayBuffer, o: number, n: number) => A, n: number) => {
        const out = new Kind(data, at, n);
        at += Math.ceil((n * 2) / 4) * 4;
        return out;
      };
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(30, 1, 10, 2000);
      const car = new T.Group();
      scene.add(car);
      const tint: Record<string, string> = {
        body: "#9cc4ff",
        doorL: "#c5dcff",
        doorR: "#c5dcff",
        chassis: "#f4f4f6",
        power: "#ff9a4d",
        cabin: "#c7a6ff",
      };
      const strength: Record<string, number> = { body: 0.34, doorL: 0.6, doorR: 0.6, chassis: 0.3, power: 0.85, cabin: 0.6 };
      const layers = LAYERS.map((id, i) => {
        const [lv, li, tv, ti] = head.slice(i * 4, i * 4 + 4);
        const group = new T.Group();
        const pivot = new T.Vector3(...(id === "doorL" ? [30, 14, 34] : id === "doorR" ? [30, 14, -34] : [0, 0, 0]));
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.BufferAttribute(Float32Array.from(take(Int16Array, lv * 3), (n) => n / 300), 3));
        g.setIndex(new T.BufferAttribute(take(Uint16Array, li), 1));
        g.translate(-pivot.x, -pivot.y, -pivot.z);
        const line = new T.LineBasicMaterial({
          color: tint[id],
          transparent: true,
          opacity: strength[id],
          blending: T.AdditiveBlending,
          depthWrite: false,
        });
        group.add(new T.LineSegments(g, line));
        const sp = Float32Array.from(take(Int16Array, tv * 3), (n) => n / 300);
        const si = take(Uint16Array, ti);
        let glass: import("three").MeshPhysicalMaterial | null = null;
        if (tv) {
          const m = new T.BufferGeometry();
          m.setAttribute("position", new T.BufferAttribute(sp, 3));
          m.setIndex(new T.BufferAttribute(si, 1));
          m.computeVertexNormals();
          glass = new T.MeshPhysicalMaterial({
            color: "#2a4a78",
            metalness: 0.5,
            roughness: 0.22,
            clearcoat: 1,
            transparent: true,
            opacity: 0.42,
            side: T.DoubleSide,
            depthWrite: false,
          });
          group.add(new T.Mesh(m, glass));
        }
        group.position.copy(pivot);
        car.add(group);
        return { id, group, line, glass, home: pivot, glow: 1 };
      });
      scene.add(new T.HemisphereLight("#cfe0ff", "#2a1206", 1.6));
      const key = new T.DirectionalLight("#ffffff", 4);
      key.position.set(60, 120, 80);
      const rim = new T.DirectionalLight("#ff8a3d", 5);
      rim.position.set(-120, 30, -60);
      scene.add(key, rim);

      let w = 1;
      let yaw = 0.7;
      let pitch = 0.28;
      let spin = 0;
      let open = 0;
      let split = 0;
      let drag: { x: number; y: number } | null = null;
      let raf = 0;
      let last = 0;
      let seen = false;

      const render = (dt: number) => {
        const k = calm ? 1 : 1 - Math.exp(-dt * 5);
        const { focus, apart } = want.current;
        split += (apart / 100 - split) * k;
        open += ((focus === "doors" ? 1 : 0) - open) * k;
        const lift: Record<string, number> = { body: 34, doorL: 34, doorR: 34, cabin: 12, power: -4, chassis: -26 };
        for (const l of layers) {
          l.group.position.set(l.home.x, l.home.y + lift[l.id] * split, l.home.z);
          if (l.id === "doorL") l.group.rotation.set(-open * 0.35, 0, open * -1.05);
          if (l.id === "doorR") l.group.rotation.set(open * 0.35, 0, open * -1.05);
          const mine = focus === "all" || focus === l.id || (focus === "doors" && l.id.startsWith("door"));
          l.glow += ((mine ? (focus === "all" ? 1 : 1.9) : 0.32) - l.glow) * k;
          l.line.opacity = Math.min(1, strength[l.id] * l.glow);
          if (l.glass) l.glass.opacity = 0.42 * Math.min(1, l.glow);
        }
        const far = (w < 560 ? 375 : 330) + split * 60;
        camera.position.set(Math.sin(yaw) * Math.cos(pitch) * far, 24 + Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far);
        camera.lookAt(0, 22, 0);
        gl.render(scene, camera);
      };
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (!drag) {
          spin *= Math.exp(-dt * 2.2);
          if (!calm) yaw += (spin + 0.16) * dt;
        }
        render(dt);
      };
      const wake = () => {
        cancelAnimationFrame(raf);
        if (!seen || document.hidden) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      };
      const size = new ResizeObserver(() => {
        w = el.clientWidth;
        const h = el.clientHeight;
        gl.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
        gl.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        render(0);
      });
      size.observe(el);
      const io = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        wake();
      });
      io.observe(el);
      const down = (e: PointerEvent) => {
        drag = { x: e.clientX, y: e.clientY };
        canvas.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        yaw -= dx * 0.007;
        spin = -dx * 0.35;
        if (e.pointerType !== "touch") pitch = Math.min(1.35, Math.max(-0.05, pitch + (e.clientY - drag.y) * 0.005));
        drag = { x: e.clientX, y: e.clientY };
      };
      const up = () => (drag = null);
      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", up);
      document.addEventListener("visibilitychange", wake);
      stop = () => {
        cancelAnimationFrame(raf);
        size.disconnect();
        io.disconnect();
        document.removeEventListener("visibilitychange", wake);
        scene.traverse((o) => {
          const m = o as import("three").Mesh;
          m.geometry?.dispose();
          (m.material as import("three").Material | undefined)?.dispose?.();
        });
        gl.dispose();
        canvas.remove();
      };
    };

    // Nothing downloads until the car is nearly on screen.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        start().catch(() => setPlain(true));
      },
      { rootMargin: "600px" },
    );
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      stop();
    };
  }, []);

  const view = views.find((v) => v.id === focus)!;
  return (
    <div className="car">
      <div ref={box} className="car-view" role="img" aria-label="A wireframe hypercar you can turn and take apart.">
        {plain && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/films/torquelens-poster.webp" alt="" loading="lazy" />
        )}
      </div>
      {!plain && (
        <div className="car-tools">
          <div className="chips" role="group" aria-label="Show a system">
            {views.map((v) => (
              <button key={v.id} type="button" aria-pressed={focus === v.id} onClick={() => setFocus(v.id)}>
                {v.label}
              </button>
            ))}
          </div>
          <label className="slider">
            <span>Take it apart</span>
            <input type="range" min={0} max={100} value={apart} onChange={(e) => setApart(Number(e.target.value))} />
          </label>
          <p aria-live="polite">{view.note}</p>
        </div>
      )}
    </div>
  );
}
