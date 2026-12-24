import { SHAPES, SHAPE_NAMES, type ShapeName } from "../lib/shapes";
import { clamp, pick, rand } from "./env";

/** Canvas engine behind the hero pattern and the arcade game. Every shape can be cut twice. */
export interface Piece {
  x: number; y: number; vx: number; vy: number; rot: number; vr: number;
  size: number; shape: ShapeName | "lag"; color: string;
  cuts: { ang: number; side: 1 | -1 }[];
  cool: number; age: number; loose: boolean; depth: number;
}
interface Options {
  game?: boolean;
  onCut?: (piece: Piece, x: number, y: number) => void;
  onTick?: (dt: number) => void;
}
const INK = "#14101e";
const FLASH = ["#ff3d7f", "#38d6ff", "#ffffff"];

export class Slicer {
  pieces: Piece[] = [];
  w = 0;
  h = 0;
  private ctx: CanvasRenderingContext2D;
  private paths = {} as Record<ShapeName, Path2D>;
  private trail: { x: number; y: number; t: number }[] = [];
  private raf = 0;
  private last = 0;
  private px = 0;
  private py = 0;

  constructor(private canvas: HTMLCanvasElement, host: HTMLElement, private opt: Options = {}) {
    this.ctx = canvas.getContext("2d")!;
    for (const n of SHAPE_NAMES) this.paths[n] = new Path2D(SHAPES[n]);
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(canvas);
    this.resize();
    host.addEventListener("pointermove", (e) => this.move(e), { passive: true });
    host.addEventListener("pointerdown", () => (this.trail = []), { passive: true });
    host.addEventListener("pointerleave", () => (this.trail = []), { passive: true });
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const first = !this.w;
    const grown = Math.abs(width - this.w) > 80;
    this.w = width;
    this.h = height;
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!this.opt.game && (first || grown)) this.scatter();
    this.draw();
  }

  /** Spread the banner pattern evenly on a jittered grid. */
  scatter() {
    const cell = clamp(this.w / 9, 84, 150);
    this.pieces = [];
    let i = 0;
    for (let y = cell / 2; y < this.h + cell; y += cell)
      for (let x = cell / 2; x < this.w + cell; x += cell) {
        const depth = rand(0.5, 1);
        this.pieces.push(this.make({
          x: x + rand(-0.32, 0.32) * cell, y: y + rand(-0.32, 0.32) * cell,
          vx: rand(-7, 7), vy: -rand(5, 13) * depth, vr: rand(-0.16, 0.16), rot: rand(-0.4, 0.4),
          size: cell * rand(0.2, 0.42) * depth, shape: SHAPE_NAMES[i++ % SHAPE_NAMES.length], color: "#f5b214", depth,
        }));
      }
  }

  make(p: Partial<Piece>): Piece {
    return { x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, size: 40, shape: "tri", color: "#fff", cuts: [], cool: 0, age: 0, loose: false, depth: 1, ...p };
  }

  private center(p: Piece) {
    let { x, y } = p;
    for (const c of p.cuts) {
      const a = p.rot + c.ang;
      x += -Math.sin(a) * c.side * p.size * 0.24;
      y += Math.cos(a) * c.side * p.size * 0.24;
    }
    return { x, y };
  }

  private move(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const now = performance.now();
    this.px = (x / this.w - 0.5) * 2;
    this.py = (y / this.h - 0.5) * 2;
    const prev = this.trail[this.trail.length - 1];
    this.trail.push({ x, y, t: now });
    if (!prev || now - prev.t > 90) return;
    const dx = x - prev.x;
    const dy = y - prev.y;
    const speed = Math.hypot(dx, dy) / Math.max(8, now - prev.t);
    if (speed < (this.opt.game ? 0.25 : 0.55)) return;
    this.cutLine(prev.x, prev.y, x, y);
  }

  cutLine(x0: number, y0: number, x1: number, y1: number) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    const ang = Math.atan2(dy, dx);
    for (const p of [...this.pieces]) {
      if (p.cool > 0 || p.cuts.length >= 2) continue;
      const c = this.center(p);
      const t = clamp(((c.x - x0) * dx + (c.y - y0) * dy) / len2, 0, 1);
      const d = Math.hypot(c.x - (x0 + dx * t), c.y - (y0 + dy * t));
      if (d > Math.max(p.size * (p.cuts.length ? 0.42 : 0.58), 16)) continue;
      this.opt.onCut?.(p, c.x, c.y);
      this.pieces.splice(this.pieces.indexOf(p), 1);
      if (p.shape === "lag") continue;
      const local = ang - p.rot;
      const color = this.opt.game || p.loose ? p.color : pick(FLASH);
      for (const side of [1, -1] as const) {
        const push = this.opt.game ? 90 : 70;
        this.pieces.push({
          ...p, color, loose: true, cool: 0.16, age: 0,
          cuts: [...p.cuts, { ang: local, side }],
          vx: (this.opt.game ? p.vx * 0.6 : 0) - Math.sin(ang) * side * push + Math.cos(ang) * 40,
          vy: (this.opt.game ? p.vy * 0.6 : -60) + Math.cos(ang) * side * push,
          vr: p.vr + side * rand(0.8, 2.4),
        });
      }
    }
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - this.last) / 1000, 0.04);
      this.last = now;
      this.tick(dt, now);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private tick(dt: number, now: number) {
    this.opt.onTick?.(dt);
    const g = this.opt.game ? 620 : 520;
    for (const p of this.pieces) {
      p.age += dt;
      p.cool -= dt;
      if (this.opt.game || p.loose) p.vy += g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (!this.opt.game && !p.loose) {
        const m = p.size;
        if (p.y < -m) { p.y = this.h + m; p.x = rand(0, this.w); }
        if (p.x < -m) p.x = this.w + m;
        if (p.x > this.w + m) p.x = -m;
      }
    }
    const before = this.pieces.length;
    this.pieces = this.pieces.filter((p) => p.y < this.h + p.size * 1.6 || (!p.loose && !this.opt.game) || (this.opt.game && p.vy < 0));
    if (!this.opt.game && before !== this.pieces.length) {
      // Top the pattern back up from below so it never runs dry.
      const whole = this.pieces.filter((p) => !p.loose).length;
      const cell = clamp(this.w / 9, 84, 150);
      const want = Math.floor((this.w / cell) * (this.h / cell));
      for (let i = whole; i < want; i++) {
        const depth = rand(0.5, 1);
        this.pieces.push(this.make({
          x: rand(0, this.w), y: this.h + rand(10, 160), vx: rand(-7, 7), vy: -rand(18, 40) * depth, vr: rand(-0.2, 0.2),
          size: cell * rand(0.2, 0.42) * depth, shape: pick(SHAPE_NAMES), color: "#f5b214", depth,
        }));
      }
    }
    while (this.trail.length && now - this.trail[0].t > 130) this.trail.shift();
    this.draw();
  }

  draw() {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    for (const p of this.pieces) {
      const s = p.size / 100;
      const par = this.opt.game || p.loose ? 0 : p.depth * 14;
      ctx.save();
      ctx.translate(p.x - this.px * par, p.y - this.py * par);
      ctx.rotate(p.rot);
      const R = p.size;
      for (const c of p.cuts) {
        ctx.rotate(c.ang);
        ctx.beginPath();
        ctx.rect(-R * 1.5, c.side > 0 ? 0 : -R * 1.5, R * 3, R * 1.5);
        ctx.clip();
        ctx.rotate(-c.ang);
      }
      ctx.scale(s, s);
      if (p.shape === "lag") this.lag();
      else {
        const path = this.paths[p.shape];
        if (this.opt.game) {
          ctx.lineJoin = "round";
          ctx.lineWidth = 16;
          ctx.strokeStyle = INK;
          ctx.stroke(path);
          ctx.fillStyle = INK;
          ctx.save();
          ctx.translate(5, 7);
          ctx.stroke(path);
          ctx.restore();
        }
        ctx.fillStyle = p.color;
        ctx.fill(path, "evenodd");
      }
      ctx.restore();
    }
    this.blade();
  }

  private lag() {
    const { ctx } = this;
    ctx.fillStyle = INK;
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const r = i % 2 ? 36 : 54;
      const a = (i / 20) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fill();
    ctx.fillStyle = "#ff3d7f";
    ctx.font = '900 27px "Archivo Variable", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("LAG", 0, 2);
  }

  private blade() {
    const t = this.trail;
    if (t.length < 3) return;
    const { ctx } = this;
    const outline = (k: number) => {
      ctx.beginPath();
      const side: [number, number][] = [];
      for (let i = 0; i < t.length; i++) {
        const a = t[Math.max(0, i - 1)];
        const b = t[Math.min(t.length - 1, i + 1)];
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const r = (i / (t.length - 1)) * k;
        const nx = (-(b.y - a.y) / l) * r;
        const ny = ((b.x - a.x) / l) * r;
        ctx.lineTo(t[i].x + nx, t[i].y + ny);
        side.push([t[i].x - nx, t[i].y - ny]);
      }
      for (const [x, y] of side.reverse()) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = INK;
    outline(6.5);
    ctx.fillStyle = "#fff";
    outline(3.2);
  }
}
