"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { coverScreen, visibleRect } from "@/components/page-transition";
import { useRouter } from "next/navigation";
import { API_URL, setToken, type Seller } from "@/lib/api";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  TriangleAlert,
} from "lucide-react";

type Phase = "idle" | "loading" | "flying";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const center = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/**
 * Fly a loading orb from the sign-in button to the logo along a curve.
 * Built imperatively: it only lives for the length of the flight.
 */
async function flyOrb(from: { x: number; y: number }, to: { x: number; y: number }) {
  const SIZE = 44;
  const orb = document.createElement("div");
  orb.setAttribute("aria-hidden", "true");
  orb.className =
    "pointer-events-none fixed top-0 left-0 z-[210] flex items-center justify-center rounded-full bg-mint shadow-[0_0_0_6px_color-mix(in_srgb,var(--mint)_22%,transparent),0_12px_40px_-6px_var(--mint)]";
  orb.style.width = orb.style.height = `${SIZE}px`;
  orb.innerHTML =
    '<span class="block h-5 w-5 animate-spin rounded-full border-2 border-on-accent/25 border-t-on-accent"></span>';
  document.body.appendChild(orb);

  // Quadratic bezier that arcs up and over towards the logo.
  const ctrl = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - Math.abs(from.x - to.x) * 0.28 - 60 };
  const steps = 24;
  const frames: Keyframe[] = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * ctrl.x + t ** 2 * to.x - SIZE / 2;
    const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * ctrl.y + t ** 2 * to.y - SIZE / 2;
    const scale = t < 0.15 ? 0.4 + t * 4 : t > 0.85 ? 1 - (t - 0.85) * 2.6 : 1;
    return { transform: `translate(${x}px, ${y}px) scale(${scale})`, offset: t };
  });
  await orb.animate(frames, { duration: 820, easing: "cubic-bezier(0.55, 0, 0.25, 1)", fill: "forwards" }).finished;
  orb.remove();
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Load the dashboard in the background so signing in is instant.
  useEffect(() => {
    router.prefetch("/");
  }, [router]);

  // Sent here because the session ended (password changed, access removed, expired).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("ended") !== "1") return;
    // After hydration, so the server and first client render match.
    const t = window.setTimeout(() => setError("Your session has ended. Please sign in again."), 0);
    return () => window.clearTimeout(t);
  }, []);

  // Pages stay mounted (hidden) after navigating away, so put the form
  // back to its idle state when this page is hidden.
  useLayoutEffect(
    () => () => {
      setPhase("idle");
      setError("");
    },
    [],
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!EMAIL.test(email.trim())) return setError("Enter a valid email address.");
    if (!password.trim()) return setError("Enter your password to continue.");

    setPhase("loading");
    try {
      // Plain fetch (not api()) so a refusal can carry the admin's reason (`note`).
      const res = await fetch(`${API_URL}/seller/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const r = (await res.json().catch(() => ({}))) as { token?: string; seller?: Seller; message?: string; note?: string };
      if (!res.ok || !r.token) {
        setPhase("idle");
        const reason = r.note ? ` Reason: ${r.note}` : "";
        return setError(`${r.message || "Sign in failed. Please try again."}${reason}`);
      }
      setToken(r.token);
    } catch {
      setPhase("idle");
      return setError("Can't reach the server. Check your connection and try again.");
    }
    await wait(150);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const logo = visibleRect("[data-login-logo]");
    const button = buttonRef.current?.getBoundingClientRect();
    if (reduced || !logo || !button) return router.push("/");

    // Loader leaves the button and lands on the logo…
    setPhase("flying");
    const target = center(logo);
    await flyOrb(center(button), target);
    document
      .querySelectorAll<HTMLElement>("[data-login-logo]")
      .forEach((el) =>
        el.animate(
          [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }],
          { duration: 380, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
        ),
      );
    // …then the dashboard slides in.
    coverScreen(() => router.push("/"));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <Field id="email" label="Work email" icon={Mail}>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder=" "
          className="peer w-full rounded-xl border border-border bg-ink px-10 pt-5 pb-2 text-sm text-foreground transition-colors outline-none hover:border-muted focus:border-mint"
        />
      </Field>

      <div className="space-y-2">
        <Field id="password" label="Password" icon={Lock}>
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
            onBlur={() => setCapsLock(false)}
            placeholder=" "
            className="peer w-full rounded-xl border border-border bg-ink px-10 pt-5 pr-11 pb-2 text-sm text-foreground transition-colors outline-none hover:border-muted focus:border-mint"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute top-1/2 right-3 -translate-y-1/2 text-muted hover:text-foreground"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </Field>
        <div className="flex items-center justify-between gap-3">
          {capsLock ? (
            <p className="inline-flex items-center gap-1.5 text-xs text-brass">
              <TriangleAlert className="h-3.5 w-3.5" /> Caps Lock is on
            </p>
          ) : (
            <span />
          )}
          <Link href="/forgot-password" className="text-xs font-medium text-mint hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="animate-fade-up rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      <button
        ref={buttonRef}
        type="submit"
        disabled={phase !== "idle"}
        className={`group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-4 py-3 text-sm font-semibold text-on-accent transition-all duration-300 disabled:cursor-not-allowed ${
          phase === "flying"
            ? "bg-mint/70"
            : "bg-mint hover:shadow-[0_10px_30px_-10px_var(--mint)]"
        }`}
      >
        <span aria-hidden className="login-sheen absolute inset-0" />
        {phase === "loading" ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
          </>
        ) : phase === "flying" ? (
          <>
            <Check className="h-4 w-4" /> Opening your dashboard
          </>
        ) : (
          <>
            Sign in
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  icon: Icon,
  children,
}: {
  id: string;
  label: string;
  icon: typeof Mail;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3.5 z-10 h-4 w-4 -translate-y-1/2 text-muted" />
      {children}
      <label
        htmlFor={id}
        className="pointer-events-none absolute top-1/2 left-10 -translate-y-1/2 text-sm text-muted transition-all duration-200 peer-focus:top-3 peer-focus:text-[11px] peer-focus:text-mint peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-[11px]"
      >
        {label}
      </label>
    </div>
  );
}
