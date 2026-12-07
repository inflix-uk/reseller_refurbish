"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/components/theme-provider";

/* ------------------------------------------------------------------ *
 * A pendant lamp with a real pull cord.
 *
 * The cord is a Verlet rope: N links that can go slack but never stretch,
 * pulled down by gravity, with a heavier bead at the end. Pulling draws
 * extra cord out of the lamp against a spring inside it; the switch clicks
 * once that's past THRESH, and on release the spring reels the cord back in,
 * so the bead recoils and swings. The shade hangs from a pivot and swings
 * too, and the cord follows it.
 *
 * Lamp on = light mode, lamp off = dark mode.
 * ------------------------------------------------------------------ */

const N = 10; // rope links
const REST = 24; // cord length at rest, px
const MAX = 36; // most cord that can be pulled out, px
const THRESH = 13; // pull needed to click the switch, px
const G = 1500; // gravity, px/s²
const K = 900; // retract spring stiffness
const C = 24; // retract spring damping
const AIR = 0.994; // per-step velocity damping
const BEAD_W = 0.3; // bead inverse mass (heavier than a link)
const STEP = 1 / 120;

// SVG geometry (px). The shade hangs from the pivot on the ceiling at (PX, 0).
const W = 120;
const PX = 60;
const ANCHOR = { x: 71, y: 27 }; // where the cord leaves the shade, unrotated
const SHADE_K = 70; // shade swing stiffness
const SHADE_C = 2.4; // shade swing damping

const deg = Math.PI / 180;

export function LampToggle() {
  const { theme, toggleTheme } = useTheme();
  const on = theme === "light";

  const cordRef = useRef<SVGPathElement>(null);
  const beadRef = useRef<SVGGElement>(null);
  const shadeRef = useRef<SVGGElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const toggleRef = useRef(toggleTheme);
  useEffect(() => {
    toggleRef.current = toggleTheme;
  }, [toggleTheme]);

  // All simulation state lives in one mutable ref; React never re-renders per frame.
  const sim = useRef<{
    x: Float64Array;
    y: Float64Array;
    px: Float64Array;
    py: Float64Array;
    ext: number;
    ve: number;
    ang: number;
    angV: number;
    latched: boolean;
    drag: null | { tx: number; ty: number; sx: number; sy: number; t0: number; moved: boolean };
    raf: number;
    last: number;
    acc: number;
    calm: number;
  } | null>(null);

  /* ---------- physics ---------- */

  const anchor = (ang: number) => {
    const dx = ANCHOR.x - PX;
    const dy = ANCHOR.y;
    const c = Math.cos(ang * deg);
    const s = Math.sin(ang * deg);
    return { x: PX + dx * c - dy * s, y: dx * s + dy * c };
  };

  const init = () => {
    const s = {
      x: new Float64Array(N + 1),
      y: new Float64Array(N + 1),
      px: new Float64Array(N + 1),
      py: new Float64Array(N + 1),
      ext: 0,
      ve: 0,
      ang: 0,
      angV: 0,
      latched: false,
      drag: null,
      raf: 0,
      last: 0,
      acc: 0,
      calm: 0,
    };
    for (let i = 0; i <= N; i++) {
      s.x[i] = s.px[i] = ANCHOR.x;
      s.y[i] = s.py[i] = ANCHOR.y + (i * REST) / N;
    }
    return s;
  };

  const step = (dt: number) => {
    const s = sim.current!;
    const dragging = !!s.drag;

    // Shade: damped pendulum, leaning towards the bead while the cord is taut.
    const target = s.ext > 0.5 ? Math.max(-12, Math.min(12, (s.x[N] - ANCHOR.x) * 0.3)) : 0;
    s.angV += (-SHADE_K * (s.ang - target) - SHADE_C * s.angV) * dt;
    s.ang += s.angV * dt;

    // Cord pulled out of the lamp: a spring reels it back in when you let go.
    if (!dragging) {
      s.ve += (-K * s.ext - C * s.ve) * dt;
      s.ext += s.ve * dt;
      if (s.ext < 0) {
        s.ext = 0;
        if (s.ve < 0) s.ve *= -0.15; // the stop inside the lamp
      }
    }

    // Integrate (Verlet) with gravity.
    const a = anchor(s.ang);
    s.x[0] = s.px[0] = a.x;
    s.y[0] = s.py[0] = a.y;
    for (let i = 1; i <= N; i++) {
      if (dragging && i === N) continue;
      const vx = (s.x[i] - s.px[i]) * AIR;
      const vy = (s.y[i] - s.py[i]) * AIR;
      s.px[i] = s.x[i];
      s.py[i] = s.y[i];
      s.x[i] += vx;
      s.y[i] += vy + G * dt * dt;
    }

    // The hand holds the bead, but can't pull out more cord than the lamp has.
    if (s.drag) {
      let tx = s.drag.tx;
      let ty = s.drag.ty;
      const dx = tx - a.x;
      const dy = ty - a.y;
      const d = Math.hypot(dx, dy);
      const reach = REST + MAX;
      if (d > reach) {
        tx = a.x + (dx / d) * reach;
        ty = a.y + (dy / d) * reach;
      }
      s.px[N] = s.x[N];
      s.py[N] = s.y[N];
      s.x[N] = tx;
      s.y[N] = ty;
      const prev = s.ext;
      s.ext = Math.max(0, Math.min(MAX, Math.hypot(tx - a.x, ty - a.y) - REST));
      s.ve = (s.ext - prev) / dt;
    }

    // Rope constraints: links may go slack but never stretch.
    const L = (REST + s.ext) / N;
    for (let it = 0; it < 14; it++) {
      for (let i = 0; i < N; i++) {
        const j = i + 1;
        const dx = s.x[j] - s.x[i];
        const dy = s.y[j] - s.y[i];
        const d = Math.hypot(dx, dy);
        if (d <= L || d === 0) continue;
        const wi = i === 0 ? 0 : 1;
        const wj = j === N ? (dragging ? 0 : BEAD_W) : 1;
        const w = wi + wj;
        if (!w) continue;
        const k = (d - L) / d / w;
        s.x[i] += dx * k * wi;
        s.y[i] += dy * k * wi;
        s.x[j] -= dx * k * wj;
        s.y[j] -= dy * k * wj;
      }
    }

    // The switch clicks once on the way down, and re-arms when the cord is back.
    if (!s.latched && s.ext >= THRESH) {
      s.latched = true;
      toggleRef.current();
      s.angV += (s.x[N] >= a.x ? 1 : -1) * 55; // the jolt sets the shade swinging
      if (typeof navigator !== "undefined") navigator.vibrate?.(8);
    } else if (s.latched && s.ext < 3 && !dragging) {
      s.latched = false;
    }
  };

  const draw = () => {
    const s = sim.current!;
    let d = `M${s.x[0].toFixed(2)} ${s.y[0].toFixed(2)}`;
    for (let i = 1; i <= N; i++) d += ` L${s.x[i].toFixed(2)} ${s.y[i].toFixed(2)}`;
    cordRef.current?.setAttribute("d", d);
    beadRef.current?.setAttribute("transform", `translate(${s.x[N].toFixed(2)} ${s.y[N].toFixed(2)})`);
    shadeRef.current?.setAttribute("transform", `rotate(${s.ang.toFixed(3)} ${PX} 0)`);
  };

  const loop = (now: number) => {
    const s = sim.current!;
    const frame = Math.min(0.05, (now - (s.last || now)) / 1000);
    s.last = now;
    s.acc += frame;
    while (s.acc >= STEP) {
      step(STEP);
      s.acc -= STEP;
    }
    draw();

    // Sleep once everything has come to rest.
    let motion = Math.abs(s.ve) + Math.abs(s.angV) + Math.abs(s.ang) + s.ext;
    for (let i = 1; i <= N; i++) motion += Math.abs(s.x[i] - s.px[i]) + Math.abs(s.y[i] - s.py[i]);
    s.calm = !s.drag && motion < 0.02 ? s.calm + 1 : 0;
    if (s.calm > 20) {
      s.raf = 0;
      s.last = 0;
      return;
    }
    s.raf = requestAnimationFrame(loop);
  };

  const wake = () => {
    const s = sim.current!;
    s.calm = 0;
    if (!s.raf) s.raf = requestAnimationFrame(loop);
  };

  useEffect(() => {
    sim.current = init();
    draw();
    wake();
    return () => cancelAnimationFrame(sim.current?.raf ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- input ---------- */

  const local = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /** A quick tug, for clicks and the keyboard. */
  const tug = () => {
    const s = sim.current;
    if (!s) return;
    s.ve = 860; // yank cord out of the lamp (peaks ≈17px, past THRESH)…
    for (let i = 1; i <= N; i++) s.py[i] = s.y[i] - (i / N) * 7; // …and send it downwards
    wake();
  };

  return (
    <div className="relative h-14 w-16 shrink-0 select-none">
      <svg
        ref={svgRef}
        width={W}
        height={64}
        className="pointer-events-none absolute top-0 overflow-visible"
        style={{ left: `calc(50% - ${PX}px)` }}
        aria-hidden={false}
      >
        <defs>
          <radialGradient id="lamp-cone" cx="50%" cy="0%" r="100%">
            <stop offset="0%" stopColor="rgb(255,214,120)" stopOpacity="0.2" />
            <stop offset="70%" stopColor="rgb(255,214,120)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="lamp-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="color-mix(in srgb, var(--brass) 80%, white)" />
            <stop offset="100%" stopColor="var(--brass)" />
          </linearGradient>
          <radialGradient id="lamp-bulb">
            <stop offset="0%" stopColor="#fffbe8" />
            <stop offset="60%" stopColor="#ffe9a8" />
            <stop offset="100%" stopColor="#ffd46e" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ceiling rose */}
        <rect x={PX - 7} y={-2} width={14} height={4} rx={2} className="fill-foreground/25" />

        {/* shade on its pivot (cone and bulb swing with it) */}
        <g ref={shadeRef}>
          <path
            d={`M${PX - 8} 30 L${PX + 8} 30 L${PX + 90} 210 L${PX - 90} 210 Z`}
            fill="url(#lamp-cone)"
            className="transition-opacity duration-500"
            style={{ opacity: on ? 1 : 0 }}
          />
          <line x1={PX} y1={0} x2={PX} y2={11} className="stroke-foreground/35" strokeWidth={1} />
          <rect x={PX - 3} y={10} width={6} height={4} rx={1} className="fill-foreground/40" />
          <circle cx={PX} cy={29} r={12} fill="url(#lamp-bulb)" className="transition-opacity duration-500" style={{ opacity: on ? 1 : 0 }} />
          <ellipse cx={PX} cy={28} rx={5} ry={3.2} className="transition-colors duration-500" fill={on ? "#fff4cc" : "var(--muted)"} fillOpacity={on ? 1 : 0.35} />
          <path
            d={`M${PX - 18} 28 C${PX - 18} 16 ${PX - 9} 13 ${PX} 13 C${PX + 9} 13 ${PX + 18} 16 ${PX + 18} 28 Z`}
            fill={on ? "url(#lamp-shade)" : "var(--ink-hover)"}
            className={on ? "" : "stroke-border"}
            strokeWidth={1}
            style={{ filter: on ? "drop-shadow(0 4px 10px color-mix(in srgb, var(--brass) 70%, transparent))" : "none" }}
          />
          <path d={`M${PX - 12} 19 C${PX - 8} 16 ${PX - 3} 15.5 ${PX + 1} 15.5`} stroke="white" strokeOpacity={0.25} strokeWidth={1.2} fill="none" strokeLinecap="round" />
        </g>

        {/* the cord */}
        <path ref={cordRef} fill="none" className="stroke-foreground/50" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" />

        {/* bead: the handle you pull */}
        <g
          ref={beadRef}
          role="switch"
          aria-checked={on}
          aria-label={on ? "Pull the lamp cord for dark mode" : "Pull the lamp cord for light mode"}
          tabIndex={0}
          className="lamp-bead pointer-events-auto cursor-grab outline-none active:cursor-grabbing"
          style={{ touchAction: "none" }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              tug();
            }
          }}
          onPointerDown={(e) => {
            if (e.button !== 0 || !sim.current) return;
            (e.currentTarget as Element).setPointerCapture(e.pointerId);
            const p = local(e);
            sim.current.drag = { tx: p.x, ty: p.y, sx: e.clientX, sy: e.clientY, t0: performance.now(), moved: false };
            wake();
          }}
          onPointerMove={(e) => {
            const s = sim.current;
            const d = s?.drag;
            if (!s || !d) return;
            const p = local(e);
            s.drag = { ...d, tx: p.x, ty: p.y, moved: d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 4 };
          }}
          onPointerUp={(e) => {
            const s = sim.current;
            const d = s?.drag;
            if (!s || !d) return;
            (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
            s.drag = null; // let go: the spring and gravity take over
            if (!d.moved && performance.now() - d.t0 < 400) tug();
            wake();
          }}
          onPointerCancel={() => {
            if (sim.current) sim.current.drag = null;
            wake();
          }}
        >
          <title>{on ? "Pull for dark mode" : "Pull for light mode"}</title>
          <circle r={12} fill="transparent" />
          <circle r={3.6} className="lamp-bead-dot transition-colors duration-300" fill={on ? "var(--brass)" : "var(--muted)"} />
          <circle r={1.2} cx={-1} cy={-1.2} fill="white" fillOpacity={0.35} />
        </g>
      </svg>
    </div>
  );
}
