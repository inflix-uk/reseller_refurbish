/**
 * The app-wide loading mark: SD badge with an orbiting ring, a label and an
 * indeterminate bar. No hooks, so it works in server and client components.
 */
export function Loader({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-4">
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-mint text-lg font-semibold text-on-accent shadow-[0_0_40px_-6px_var(--mint)]">
        SD
        <span aria-hidden className="absolute -inset-2 animate-spin rounded-full border-2 border-mint/20 border-t-mint [animation-duration:900ms]" />
        <span aria-hidden className="loader-pulse absolute inset-0 rounded-full bg-mint" />
      </span>
      <p className="text-sm font-medium text-foreground">{label}</p>
      <span aria-hidden className="h-1 w-40 overflow-hidden rounded-full bg-ink-hover">
        <span className="pt-progress block h-full rounded-full bg-mint" />
      </span>
    </div>
  );
}

/** Loader fixed to the centre of the viewport, fading in after a beat so quick loads don't flash. */
export function ScreenLoader({ label }: { label?: string }) {
  return (
    <div className="loader-delay pointer-events-none fixed inset-0 z-[150] flex items-center justify-center">
      <Loader label={label} />
    </div>
  );
}
