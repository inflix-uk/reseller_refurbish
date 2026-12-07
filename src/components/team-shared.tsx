"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  width = "max-w-xl",
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
  width?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="drawer-scrim absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`menu-pop relative flex max-h-[calc(100dvh-2rem)] w-full ${width} flex-col overflow-hidden rounded-2xl border border-border bg-ink-raised shadow-[0_24px_60px_rgba(0,0,0,0.5)]`}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:bg-ink-hover hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-2">{children}</div>
        <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">{footer}</div>
      </div>
    </div>,
    document.body,
  );
}

export const btnGhost = "rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:bg-ink-hover";
export const btnPrimary =
  "inline-flex items-center gap-2 rounded-lg bg-mint px-3.5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40";
export const btnDanger = "inline-flex items-center gap-2 rounded-lg bg-danger px-3.5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90";
export const inputCls =
  "w-full rounded-lg border border-border bg-ink px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted focus:border-mint/60 focus:ring-2 focus:ring-mint/20 disabled:opacity-60";

export function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  const node =
    toast &&
    createPortal(
      <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2">
        <div className="menu-pop inline-flex items-center gap-2 rounded-xl border border-border bg-ink-raised px-4 py-2.5 text-sm text-foreground shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
          <Check className="h-4 w-4 text-mint" />
          {toast}
        </div>
      </div>,
      document.body,
    );
  return [node, setToast] as const;
}

export function Checkbox({ checked, indeterminate }: { checked: boolean; indeterminate?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
        checked || indeterminate ? "border-mint bg-mint text-on-accent" : "border-border bg-ink"
      }`}
    >
      {checked ? <Check className="h-3 w-3" strokeWidth={3} /> : indeterminate ? <span className="h-0.5 w-2 rounded bg-current" /> : null}
    </span>
  );
}
