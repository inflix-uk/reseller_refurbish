"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

export type DateRange = { from: Date; to: Date };

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const DAY = 86_400_000;

const strip = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const same = (a: Date, b: Date) => strip(a).getTime() === strip(b).getTime();
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const clamp = (d: Date, min: Date, max: Date) => (d < min ? min : d > max ? max : d);
export const daysIn = (r: DateRange) => Math.round((strip(r.to).getTime() - strip(r.from).getTime()) / DAY) + 1;

export const fmtDay = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const fmtRange = (r: DateRange) => (same(r.from, r.to) ? fmtDay(r.from) : `${fmtDay(r.from)} – ${fmtDay(r.to)}`);

function monthCells(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: Array<Date | null> = Array((first.getDay() + 6) % 7).fill(null);
  for (let d = 1; d <= count; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Presets are relative to `max` (the latest day with data). */
function buildPresets(min: Date, max: Date) {
  const list: Array<{ label: string; range: DateRange }> = [
    { label: "Last 7 days", range: { from: addDays(max, -6), to: max } },
    { label: "Last 14 days", range: { from: addDays(max, -13), to: max } },
    { label: "Last 30 days", range: { from: addDays(max, -29), to: max } },
    { label: "This month", range: { from: new Date(max.getFullYear(), max.getMonth(), 1), to: max } },
    {
      label: "Last month",
      range: {
        from: new Date(max.getFullYear(), max.getMonth() - 1, 1),
        to: new Date(max.getFullYear(), max.getMonth(), 0),
      },
    },
  ];
  return list.map((p) => ({ ...p, range: { from: clamp(p.range.from, min, max), to: clamp(p.range.to, min, max) } }));
}

export function DateRangePicker({
  value,
  onChange,
  min,
  max,
}: {
  value: DateRange;
  onChange: (r: DateRange) => void;
  min: Date;
  max: Date;
}) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState<Date>(value.from);
  const [to, setTo] = useState<Date | null>(value.to);
  const [hover, setHover] = useState<Date | null>(null);
  const [month, setMonth] = useState(new Date(value.to.getFullYear(), value.to.getMonth(), 1));
  const rootRef = useRef<HTMLDivElement>(null);

  const presets = useMemo(() => buildPresets(min, max), [min, max]);
  const cells = useMemo(() => monthCells(month), [month]);
  const activePreset = presets.find((p) => same(p.range.from, value.from) && same(p.range.to, value.to));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openPicker = () => {
    setFrom(value.from);
    setTo(value.to);
    setHover(null);
    setMonth(new Date(value.to.getFullYear(), value.to.getMonth(), 1));
    setOpen((v) => !v);
  };

  const pickDay = (d: Date) => {
    // First click starts a range, second click closes it (in either direction).
    if (to || d < from) {
      setFrom(d);
      setTo(null);
    } else {
      setTo(d);
    }
  };

  const apply = (r: DateRange) => {
    onChange(r);
    setOpen(false);
  };

  const end = to ?? (hover && hover >= from ? hover : null);
  const draftLen = end ? daysIn({ from, to: end }) : 1;
  const canPrev = new Date(month.getFullYear(), month.getMonth(), 1) > min;
  const canNext = new Date(month.getFullYear(), month.getMonth() + 1, 1) <= max;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={openPicker}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
          open ? "border-mint/50 bg-ink-hover" : "border-border bg-ink hover:bg-ink-hover"
        }`}
      >
        <CalendarDays className="h-4 w-4 text-mint" />
        <span className="font-medium text-foreground">{activePreset?.label ?? `${daysIn(value)} days`}</span>
        <span className="hidden text-muted sm:inline">· {fmtRange(value)}</span>
        <ChevronDown className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date range"
          className="menu-pop absolute right-0 top-full z-40 mt-2 w-[min(92vw,520px)] overflow-hidden rounded-xl border border-border bg-ink-raised shadow-[0_24px_60px_-16px_rgba(0,0,0,0.65)]"
        >
          <div className="grid sm:grid-cols-[150px_1fr]">
            {/* presets */}
            <div className="flex gap-1 overflow-x-auto border-b border-border p-2 sm:flex-col sm:border-b-0 sm:border-r">
              {presets.map((p) => {
                const on = same(p.range.from, from) && to && same(p.range.to, to);
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => apply(p.range)}
                    className={`shrink-0 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      on ? "bg-mint-soft font-medium text-mint" : "text-muted hover:bg-ink-hover hover:text-foreground"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* calendar */}
            <div className="p-3">
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  disabled={!canPrev}
                  onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                  className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground disabled:opacity-30"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <p className="text-sm font-semibold text-foreground">
                  {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
                </p>
                <button
                  type="button"
                  disabled={!canNext}
                  onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                  className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground disabled:opacity-30"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted">
                {WEEKDAYS.map((d) => (
                  <span key={d} className="py-1">
                    {d}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-y-1" onMouseLeave={() => setHover(null)}>
                {cells.map((d, i) => {
                  if (!d) return <span key={i} className="h-9" />;
                  const disabled = d < strip(min) || d > strip(max);
                  const isStart = same(d, from);
                  const isEnd = end ? same(d, end) : false;
                  const inside = end ? d > from && d < end : false;
                  const edge = isStart || isEnd;
                  return (
                    <div
                      key={i}
                      className={`relative h-9 ${inside ? "bg-mint-soft" : ""} ${
                        isStart && end && !isEnd ? "rounded-l-lg bg-gradient-to-r from-transparent from-50% to-mint-soft to-50%" : ""
                      } ${isEnd && !isStart ? "bg-gradient-to-l from-transparent from-50% to-mint-soft to-50%" : ""}`}
                    >
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => pickDay(d)}
                        onMouseEnter={() => !to && setHover(d)}
                        className={`relative h-9 w-full rounded-lg text-sm tabular-nums transition-colors disabled:cursor-not-allowed disabled:text-muted/35 ${
                          edge
                            ? "bg-mint font-semibold text-on-accent"
                            : inside
                              ? "text-foreground hover:bg-mint/20"
                              : same(d, max)
                                ? "text-mint ring-1 ring-inset ring-mint/40 hover:bg-ink-hover"
                                : "text-foreground hover:bg-ink-hover"
                        }`}
                      >
                        {d.getDate()}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-border px-3 py-2.5">
            <p className="text-xs text-muted">
              {to ? (
                <>
                  <b className="text-foreground">{fmtRange({ from, to })}</b> · {draftLen} day{draftLen === 1 ? "" : "s"}
                </>
              ) : (
                <>Pick an end date, or click the start again for one day</>
              )}
            </p>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!to}
                onClick={() => to && apply({ from, to })}
                className="rounded-lg bg-mint px-3 py-1.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-35"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
