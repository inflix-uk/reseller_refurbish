import { Check } from "lucide-react";

const POINTS = [
  "List once, sell across the marketplace",
  "Dispatch with clear priorities each morning",
  "Track payouts without digging through sheets",
];

export function LoginShowcase() {
  return (
    <div className="relative w-full max-w-lg">
      <div className="relative overflow-hidden rounded-[1.75rem] border border-border bg-ink/50 p-6 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-mint/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -left-8 h-44 w-44 rounded-full bg-brass/15 blur-3xl"
        />

        <div className="relative">
          <p className="text-xs font-medium tracking-[0.18em] text-mint uppercase">
            Built for sellers
          </p>
          <p className="mt-4 max-w-sm text-2xl leading-snug font-semibold tracking-tight text-foreground sm:text-3xl">
            Less admin noise.
            <span className="mt-1 block text-muted">More time packing.</span>
          </p>

          <div className="mt-8 grid grid-cols-[1fr_auto] items-end gap-6">
            <ul className="space-y-3">
              {POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-muted">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint-soft text-mint">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>

            <ShopMark />
          </div>
        </div>
      </div>
    </div>
  );
}

function ShopMark() {
  return (
    <svg
      viewBox="0 0 120 140"
      className="h-28 w-24 shrink-0 text-foreground"
      aria-hidden
    >
      <rect
        x="18"
        y="42"
        width="84"
        height="86"
        rx="10"
        fill="var(--ink-raised)"
        stroke="var(--border)"
        strokeWidth="2"
      />
      <path
        d="M14 48 L60 18 L106 48"
        fill="none"
        stroke="var(--mint)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="34" y="68" width="22" height="28" rx="3" fill="var(--mint-soft)" stroke="var(--mint)" strokeWidth="1.5" />
      <rect x="64" y="68" width="22" height="28" rx="3" fill="var(--brass-soft)" stroke="var(--brass)" strokeWidth="1.5" />
      <rect x="48" y="102" width="24" height="26" rx="3" fill="color-mix(in srgb, var(--foreground) 8%, transparent)" stroke="var(--border)" strokeWidth="1.5" />
      <circle cx="66" cy="115" r="1.8" fill="var(--muted)" />
    </svg>
  );
}
