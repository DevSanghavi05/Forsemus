"use client";

import { useEffect, useRef } from "react";

const COLORS = {
  lapis: "#3d6bff",
  amethyst: "#8457f0",
  jade: "#11b086",
  orange: "#f07a2a",
  amber: "#e9a93a",
  lime: "#8cc21c",
};
const EMPTY = "rgba(17, 17, 19, 0.13)";

type Pt = { x: number; y: number; color: string };
type Home = Pt & { ox: number; oy: number; vx: number; vy: number; phase: number };
type Slot = Home & { filled: boolean; fadeIn: number };
type Traveler = { sx: number; sy: number; tx: number; ty: number; c1x: number; c1y: number; c2x: number; c2y: number; t: number; speed: number; color: string; toColor: string; slot: number; trail: number[]; wob: number };

type Part = { color: string; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void; cut?: boolean };

/* Left shape: an open box of supplies. */
const BOX: Part[] = [
  { color: COLORS.lapis, draw: (g, w, h) => { g.save(); g.translate(w * 0.26, h * 0.12); g.rotate(-0.14); g.fillRect(0, 0, w * 0.2, h * 0.5); g.restore(); } },
  { color: COLORS.amethyst, draw: (g, w, h) => { g.save(); g.translate(w * 0.47, h * 0.18); g.rotate(0.06); g.fillRect(0, 0, w * 0.17, h * 0.44); g.restore(); } },
  { color: COLORS.lime, draw: (g, w, h) => { g.save(); g.translate(w * 0.68, h * 0.04); g.rotate(0.2); g.fillRect(0, h * 0.06, w * 0.06, h * 0.48); g.beginPath(); g.moveTo(0, h * 0.06); g.lineTo(w * 0.03, 0); g.lineTo(w * 0.06, h * 0.06); g.fill(); g.restore(); } },
  { color: COLORS.jade, draw: (g, w, h) => { g.save(); g.translate(w * 0.13, h * 0.2); g.rotate(-0.32); g.fillRect(0, h * 0.06, w * 0.055, h * 0.42); g.beginPath(); g.moveTo(0, h * 0.06); g.lineTo(w * 0.0275, 0); g.lineTo(w * 0.055, h * 0.06); g.fill(); g.restore(); } },
  { color: COLORS.amber, draw: (g, w, h) => { g.beginPath(); g.moveTo(w * 0.06, h * 0.5); g.lineTo(w * 0.94, h * 0.5); g.lineTo(w * 0.88, h * 0.98); g.lineTo(w * 0.12, h * 0.98); g.closePath(); g.fill(); } },
  { color: COLORS.orange, draw: (g, w, h) => { g.beginPath(); g.moveTo(w * 0.06, h * 0.5); g.lineTo(w * 0.0, h * 0.4); g.lineTo(w * 0.3, h * 0.4); g.lineTo(w * 0.36, h * 0.5); g.closePath(); g.fill(); g.beginPath(); g.moveTo(w * 0.94, h * 0.5); g.lineTo(w * 1.0, h * 0.4); g.lineTo(w * 0.7, h * 0.4); g.lineTo(w * 0.64, h * 0.5); g.closePath(); g.fill(); } },
];

/* Right shape: a schoolhouse with a flag. */
const SCHOOL: Part[] = [
  { color: COLORS.orange, draw: (g, w, h) => { g.beginPath(); g.moveTo(w * 0.04, h * 0.44); g.lineTo(w * 0.5, h * 0.16); g.lineTo(w * 0.96, h * 0.44); g.closePath(); g.fill(); } },
  { color: COLORS.jade, draw: (g, w, h) => { g.fillRect(w * 0.1, h * 0.44, w * 0.8, h * 0.54); } },
  { color: "", cut: true, draw: (g, w, h) => {
    g.fillRect(w * 0.42, h * 0.68, w * 0.16, h * 0.3);
    for (const x of [0.17, 0.66]) { g.fillRect(w * x, h * 0.54, w * 0.17, h * 0.14); g.fillRect(w * x, h * 0.76, w * 0.17, h * 0.12); }
    g.beginPath(); g.arc(w * 0.5, h * 0.33, w * 0.055, 0, Math.PI * 2); g.fill();
  } },
  { color: COLORS.lapis, draw: (g, w, h) => { g.fillRect(w * 0.49, h * 0.0, w * 0.02, h * 0.2); } },
  { color: COLORS.amethyst, draw: (g, w, h) => { g.beginPath(); g.moveTo(w * 0.51, h * 0.0); g.lineTo(w * 0.68, h * 0.05); g.lineTo(w * 0.51, h * 0.1); g.closePath(); g.fill(); } },
];

function sample(parts: Part[], w: number, h: number, step: number, ox: number, oy: number): Pt[] {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w);
  cv.height = Math.ceil(h);
  const g = cv.getContext("2d", { willReadFrequently: true });
  if (!g) return [];
  const owner = new Int16Array(cv.width * cv.height).fill(-1);
  parts.forEach((part, idx) => {
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = "#000";
    part.draw(g, w, h);
    const data = g.getImageData(0, 0, cv.width, cv.height).data;
    for (let i = 0; i < owner.length; i++) if (data[i * 4 + 3] > 128) owner[i] = part.cut ? -1 : idx;
  });
  const pts: Pt[] = [];
  for (let y = 0; y < cv.height; y += step) {
    for (let x = 0; x < cv.width; x += step) {
      const o = owner[y * cv.width + x];
      if (o >= 0) pts.push({ x: ox + x, y: oy + y, color: parts[o].color });
    }
  }
  return pts;
}

/* Hero: a box of supplies streams, particle by particle, into an empty school until it is whole. Then it starts again. */
export function HeroParticles() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const leftLabel = useRef<HTMLDivElement>(null);
  const rightLabel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, size = 2.6;
    let homes: Home[] = [];
    let slots: Slot[] = [];
    let travelers: Traveler[] = [];
    let open: number[] = [];
    let filled = 0;
    let phase: "fill" | "hold" | "release" = "fill";
    let phaseAt = 0;
    let spawnAcc = 0;
    let raf = 0;
    let visible = true;
    let last = 0;
    let pointer: { x: number; y: number } | null = null;
    let shownPct = -1;

    const mkHome = (p: Pt): Home => ({ ...p, ox: 0, oy: 0, vx: 0, vy: 0, phase: Math.random() * Math.PI * 2 });

    const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    const layout = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = el.clientWidth;
      H = el.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      cv.style.width = W + "px";
      cv.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const narrow = W < 600;
      const sw = Math.min(W * (narrow ? 0.4 : 0.3), H * 0.62);
      const sh = sw * 0.92;
      const step = Math.max(4, Math.round(sw / (narrow ? 34 : 52)));
      size = step * 0.62;
      // centre the shapes and their labels as one block
      const labelSpace = step * 3 + 44;
      const cy = Math.max(step * 2, (H - sh - labelSpace) / 2 + H * 0.03);
      const lx = W * (narrow ? 0.26 : 0.24) - sw / 2;
      const rx = W * (narrow ? 0.74 : 0.76) - sw / 2;
      homes = sample(BOX, sw, sh, step, lx, cy).map(mkHome);
      slots = sample(SCHOOL, sw, sh, step, rx, cy).map((p) => ({ ...mkHome(p), filled: false, fadeIn: 0 }));
      open = shuffle(slots.map((_, i) => i));
      travelers = [];
      filled = 0;
      phase = "fill";
      phaseAt = performance.now();
      const place = (node: HTMLElement | null, x: number) => {
        if (!node) return;
        node.style.left = x + "px";
        node.style.top = cy + sh + step * 3 + "px";
      };
      place(leftLabel.current, lx + sw / 2);
      place(rightLabel.current, rx + sw / 2);
      if (reduce) {
        slots.forEach((s) => { s.filled = true; s.fadeIn = 1; });
        filled = slots.length;
      }
    };

    const spawn = () => {
      if (!open.length || !homes.length) return;
      const slot = open.pop() as number;
      const h = homes[Math.floor(Math.random() * homes.length)];
      const s = slots[slot];
      const lift = H * (0.25 + Math.random() * 0.25);
      const spread = (Math.random() - 0.5) * W * 0.12;
      travelers.push({
        sx: h.x, sy: h.y, tx: s.x, ty: s.y,
        c1x: h.x + W * 0.12 + spread, c1y: h.y - lift,
        c2x: s.x - W * 0.12 + spread, c2y: s.y - lift * 0.8,
        t: 0, speed: 0.45 + Math.random() * 0.35, color: h.color, toColor: s.color, slot, trail: [], wob: Math.random() * Math.PI * 2,
      });
    };

    const bez = (a: number, b: number, c: number, d: number, t: number) => {
      const u = 1 - t;
      return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    };

    const spring = (p: Home, now: number) => {
      // gentle shimmer around home, plus a push away from the pointer
      const wx = Math.sin(now * 0.0012 + p.phase) * 0.6;
      const wy = Math.cos(now * 0.001 + p.phase * 1.3) * 0.6;
      if (pointer) {
        const dx = p.x + p.ox - pointer.x;
        const dy = p.y + p.oy - pointer.y;
        const d2 = dx * dx + dy * dy;
        const R = 70;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1;
          const f = (1 - d / R) * 2.4;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
      }
      p.vx += (wx - p.ox) * 0.06;
      p.vy += (wy - p.oy) * 0.06;
      p.vx *= 0.82;
      p.vy *= 0.82;
      p.ox += p.vx;
      p.oy += p.vy;
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      ctx.clearRect(0, 0, W, H);

      // phase machine: fill the school, hold it, release it, repeat
      if (phase === "fill") {
        spawnAcc += dt * Math.max(40, slots.length / 7);
        while (spawnAcc >= 1) { spawn(); spawnAcc -= 1; }
        if (filled >= slots.length && !travelers.length) { phase = "hold"; phaseAt = now; }
      } else if (phase === "hold" && now - phaseAt > 2600) {
        phase = "release";
        phaseAt = now;
        slots.forEach((s) => { s.vx += (Math.random() - 0.5) * 9; s.vy += -Math.random() * 7 - 1; });
      } else if (phase === "release" && now - phaseAt > 1300) {
        slots.forEach((s) => { s.filled = false; s.fadeIn = 0; s.ox = 0; s.oy = 0; s.vx = 0; s.vy = 0; });
        open = shuffle(slots.map((_, i) => i));
        filled = 0;
        phase = "fill";
        phaseAt = now;
      }

      // the box of supplies
      for (const h of homes) {
        spring(h, now);
        ctx.fillStyle = h.color;
        ctx.fillRect(h.x + h.ox - size / 2, h.y + h.oy - size / 2, size, size);
      }

      // the school: faint outline where it is still empty
      const releasing = phase === "release" ? Math.min(1, (now - phaseAt) / 1300) : 0;
      for (const s of slots) {
        if (!s.filled) {
          ctx.fillStyle = EMPTY;
          ctx.fillRect(s.x - size * 0.3, s.y - size * 0.3, size * 0.6, size * 0.6);
          continue;
        }
        if (phase === "release") {
          s.vy += 0.12;
          s.vx *= 0.98;
          s.ox += s.vx;
          s.oy += s.vy;
        } else {
          spring(s, now);
        }
        s.fadeIn = Math.min(1, s.fadeIn + dt * 4);
        const k = 1 + (1 - s.fadeIn) * 1.2;
        ctx.globalAlpha = 1 - releasing;
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x + s.ox - (size * k) / 2, s.y + s.oy - (size * k) / 2, size * k, size * k);
        ctx.globalAlpha = 1;
      }

      // supplies in flight, with trails
      const keep: Traveler[] = [];
      for (const tr of travelers) {
        tr.t += dt * tr.speed;
        const e = tr.t < 0.5 ? 2 * tr.t * tr.t : 1 - Math.pow(-2 * tr.t + 2, 2) / 2;
        const t = Math.min(1, e);
        let x = bez(tr.sx, tr.c1x, tr.c2x, tr.tx, t);
        let y = bez(tr.sy, tr.c1y, tr.c2y, tr.ty, t);
        const sway = Math.sin(t * Math.PI) * Math.sin(now * 0.004 + tr.wob) * 10;
        x += sway;
        y += sway * 0.4;
        tr.trail.push(x, y);
        if (tr.trail.length > 16) tr.trail.splice(0, 2);
        // take on the school's colour halfway across
        const col = t < 0.55 ? tr.color : tr.toColor;
        if (tr.trail.length >= 4) {
          ctx.strokeStyle = col;
          ctx.lineCap = "round";
          for (let i = 2; i < tr.trail.length; i += 2) {
            ctx.globalAlpha = (i / tr.trail.length) * 0.5;
            ctx.lineWidth = size * (i / tr.trail.length) * 0.9;
            ctx.beginPath();
            ctx.moveTo(tr.trail[i - 2], tr.trail[i - 1]);
            ctx.lineTo(tr.trail[i], tr.trail[i + 1]);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        const grow = 1 + Math.sin(t * Math.PI) * 0.7;
        ctx.fillStyle = col;
        ctx.fillRect(x - (size * grow) / 2, y - (size * grow) / 2, size * grow, size * grow);
        if (tr.t >= 1) {
          const s = slots[tr.slot];
          s.filled = true;
          s.fadeIn = 0;
          filled++;
        } else {
          keep.push(tr);
        }
      }
      travelers = keep;

      const p = slots.length ? Math.round((filled / slots.length) * 100) : 0;
      const shown = phase === "release" ? 0 : p;
      if (shown !== shownPct && pct.current) {
        shownPct = shown;
        pct.current.textContent = String(shown);
      }

      if (visible && !reduce) raf = requestAnimationFrame(tick);
    };

    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    layout();
    if (reduce) { requestAnimationFrame(tick); }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !document.hidden;
      if (visible && !reduce) start(); else stop();
    });
    io.observe(el);
    const onVis = () => { visible = !document.hidden; if (visible && !reduce) start(); else stop(); };
    // re-measure whenever the stage itself changes size (late CSS, viewport, font load)
    let lastW = 0, lastH = 0;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === lastW && el.clientHeight === lastH) return;
      lastW = el.clientWidth;
      lastH = el.clientHeight;
      layout();
      if (reduce) requestAnimationFrame(tick);
    });
    ro.observe(el);
    const onMove = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const onLeave = () => { pointer = null; };
    document.addEventListener("visibilitychange", onVis);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerleave", onLeave);
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="frame hero-frame">
      <div className="stage hero-stage" ref={stage}>
        <canvas ref={canvas} role="img" aria-label="Colorful particles stream out of a box of supplies and build an empty schoolhouse until it is complete" />
        <div className="shelf-label" ref={leftLabel}><b>School with extra</b><span>Supplies to spare</span></div>
        <div className="shelf-label" ref={rightLabel}><b>School that needs</b><span><span ref={pct}>0</span>% stocked</span></div>
      </div>
    </div>
  );
}
