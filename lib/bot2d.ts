// The robots, drawn flat. Used when there is no graphics card to model them.

export interface Bot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Where it belongs. */
  hx: number;
  hy: number;
  r: number;
  /** 0 is working, 1 is marked as broken. */
  bad: number;
  lookX: number;
  lookY: number;
  hop: number;
  shut: boolean;
}

export function drawBot(ctx: CanvasRenderingContext2D, b: Bot, i: number, clock: number, calm: boolean) {
  const { r } = b;
  const shake = calm ? 0 : b.bad * (Math.sin(clock * 31 + i) > 0.55 ? 3 : 0.6);
  const x = b.x + shake;
  const y = b.y - b.hop;
  const broken = b.bad > 0.5;
  // Antenna
  ctx.strokeStyle = "#8b6a5a";
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.9);
  ctx.quadraticCurveTo(x, y - r * 1.15, x - b.vx * 0.03, y - r * 1.32);
  ctx.stroke();
  ctx.fillStyle = "#ff7a2e";
  ctx.beginPath();
  ctx.arc(x - b.vx * 0.03, y - r * 1.36, r * 0.11, 0, 7);
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r * 1.08);
  g.addColorStop(0, broken ? "#ffc49b" : "#ffffff");
  g.addColorStop(0.6, broken ? "#ff8a45" : "#f6dfcf");
  g.addColorStop(1, broken ? "#a63c0a" : "#b48a72");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
  const fx = x + b.lookX * r * 0.26;
  const fy = y + b.lookY * r * 0.18;
  ctx.fillStyle = "#1a0b07";
  ctx.beginPath();
  ctx.roundRect(fx - r * 0.66, fy - r * 0.4, r * 1.32, r * 0.8, r * 0.38);
  ctx.fill();
  ctx.strokeStyle = ctx.fillStyle = broken ? "#ff5a2a" : "#ffe9c9";
  ctx.lineWidth = r * 0.1;
  ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    const ex = fx + s * r * 0.27 + b.lookX * r * 0.06;
    const ey = fy + b.lookY * r * 0.06;
    ctx.beginPath();
    if (broken) {
      const c = r * 0.11;
      ctx.moveTo(ex - c, ey - c);
      ctx.lineTo(ex + c, ey + c);
      ctx.moveTo(ex + c, ey - c);
      ctx.lineTo(ex - c, ey + c);
      ctx.stroke();
    } else {
      ctx.ellipse(ex, ey, r * 0.1, b.shut && !calm ? r * 0.02 : r * 0.18, 0, 0, 7);
      ctx.fill();
    }
  }
}
