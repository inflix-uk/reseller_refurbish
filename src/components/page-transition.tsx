"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Loader } from "@/components/loader";

/* ------------------------------------------------------------------ *
 * Login → dashboard transition.
 *
 * One overlay lives in the root layout, so it survives the route change:
 *   cover  – panels slide up from the bottom until the screen is covered
 *   hold   – covered; the dashboard is mounting underneath
 *   reveal – panels carry on sliding up and off the top
 * The reveal starts as soon as the dashboard's sidebar logo is on screen.
 * ------------------------------------------------------------------ */

type Phase = "idle" | "cover" | "hold" | "reveal";
type State = { phase: Phase; run: number };

const PANELS = 6;
const SPREAD = 240; // ms between the first and last panel
const DURATION = 560; // ms per panel

let state: State = { phase: "idle", run: 0 };
let onCovered: (() => void) | null = null;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const IDLE: State = { phase: "idle", run: 0 };

/** Cover the screen, then call `covered` (navigate there). */
export function coverScreen(covered: () => void) {
  onCovered = covered;
  set({ phase: "cover", run: state.run + 1 });
}

/**
 * Screen is covered: start the navigation, then hold until it lands.
 * Kept outside the component on purpose: the React Compiler folded
 * `const go = onCovered; onCovered = null; go()` into calling null.
 */
function finishCover() {
  const go = onCovered;
  onCovered = null;
  go?.();
  set({ phase: "hold" });
  waitForDashboard();
}

/**
 * Keep the screen covered until the dashboard has actually painted underneath
 * (a cold dev compile can take a while), with a long safety net.
 */
function waitForDashboard() {
  const start = performance.now();
  let seen = 0;
  const tick = () => {
    if (state.phase !== "hold") return;
    seen = visibleRect("[data-sidebar-logo]") ? seen + 1 : 0;
    // A couple of frames after it appears, so the page has painted.
    if (seen >= 3 || performance.now() - start > 20000) startReveal();
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function startReveal() {
  set({ phase: "reveal", run: state.run + 1 });
}

/** First element matching `selector` that is actually visible. */
export function visibleRect(selector: string) {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return r;
  }
  return null;
}

/** Rendered once, in the root layout. */
export function PageTransition() {
  const s = useSyncExternalStore(subscribe, () => state, () => IDLE);

  // Advance the phases on timers that match the CSS animation length.
  useEffect(() => {
    if (s.phase !== "cover" && s.phase !== "reveal") return;
    const t = setTimeout(() => {
      if (s.phase === "cover") finishCover();
      else set({ phase: "idle" });
    }, SPREAD + DURATION + 40);
    return () => clearTimeout(t);
  }, [s.phase, s.run]);

  if (s.phase === "idle" || typeof document === "undefined") return null;

  const panelClass = s.phase === "reveal" ? "pt-panel-out" : s.phase === "cover" ? "pt-panel-in" : "pt-panel-hold";

  return createPortal(
    <div aria-hidden className="pointer-events-auto fixed inset-0 z-[200] flex overflow-hidden" style={{ cursor: "progress" }}>
      {Array.from({ length: PANELS }, (_, i) => (
        <span
          key={`${s.run}-${i}`}
          className={`${panelClass} -mx-px h-full flex-1`}
          style={{ animationDelay: `${Math.round((i / (PANELS - 1)) * SPREAD)}ms`, animationDuration: `${DURATION}ms` }}
        />
      ))}

      {/* centre mark while covered */}
      <div className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 ${s.phase === "reveal" ? "pt-mark-out" : "pt-mark-in"}`}>
        <Loader label="Opening your dashboard…" />
      </div>
    </div>,
    document.body,
  );
}
