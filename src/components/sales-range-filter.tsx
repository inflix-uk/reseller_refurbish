"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const PRESETS = [
  "Today",
  "Yesterday",
  "Last 7 days",
  "Last 30 days",
  "This month",
] as const;

type Preset = (typeof PRESETS)[number];

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatLabel(date: Date, preset?: Preset | null) {
  if (preset === "Last 7 days" || preset === "Last 30 days") return preset;

  const today = startOfDay(new Date());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(date, today)) return "Today";
  if (isSameDay(date, yesterday)) return "Yesterday";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getMonthDays(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;
  const cells: Array<Date | null> = [];

  for (let i = 0; i < startOffset; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, monthIndex, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
}

function applyPreset(preset: Preset) {
  const today = startOfDay(new Date());

  if (preset === "Yesterday") {
    const d = new Date(today);
    d.setDate(today.getDate() - 1);
    return d;
  }
  if (preset === "Last 7 days") {
    const d = new Date(today);
    d.setDate(today.getDate() - 6);
    return d;
  }
  if (preset === "Last 30 days") {
    const d = new Date(today);
    d.setDate(today.getDate() - 29);
    return d;
  }
  if (preset === "This month") {
    return new Date(today.getFullYear(), today.getMonth(), 1);
  }

  return today;
}

export function SalesRangeFilter() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState<Date | null>(null);
  const [selected, setSelected] = useState<Date | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<Preset | null>("Today");
  const [draft, setDraft] = useState<Date | null>(null);
  const [draftPreset, setDraftPreset] = useState<Preset | null>("Today");
  const [viewMonth, setViewMonth] = useState<Date | null>(null);

  const days = useMemo(
    () => (viewMonth ? getMonthDays(viewMonth) : []),
    [viewMonth],
  );

  useEffect(() => {
    const now = startOfDay(new Date());
    setToday(now);
    setSelected(now);
    setDraft(now);
    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function openCalendar() {
    if (!selected) return;
    setDraft(selected);
    setDraftPreset(selectedPreset);
    setViewMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
    setOpen(true);
  }

  function choosePreset(preset: Preset) {
    const next = applyPreset(preset);
    setDraft(next);
    setDraftPreset(preset);
    setViewMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  }

  function chooseDay(day: Date) {
    setDraft(day);
    setDraftPreset(null);
  }

  function applySelection() {
    if (!draft) return;
    setSelected(draft);
    setSelectedPreset(draftPreset);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={openCalendar}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-ink px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-ink-hover"
      >
        <CalendarDays className="h-3.5 w-3.5 text-muted" />
        {selected ? formatLabel(selected, selectedPreset) : "Today"}
        <ChevronDown className="h-3.5 w-3.5 text-muted" />
      </button>

      {mounted && open && draft && viewMonth && today
        ? createPortal(
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <button
                type="button"
                aria-label="Close calendar"
                className="absolute inset-0 bg-black/75 backdrop-blur-md"
                onClick={() => setOpen(false)}
              />

              <div
                role="dialog"
                aria-modal="true"
                aria-label="Sales date filter"
                className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-border bg-ink-raised shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Filter sales
                    </p>
                    <p className="text-xs text-muted">Pick a day to review</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid gap-4 p-4 sm:grid-cols-[140px_1fr]">
                  <div className="flex flex-row gap-2 overflow-x-auto sm:flex-col sm:overflow-visible">
                    {PRESETS.map((preset) => {
                      const isActive = draftPreset === preset;

                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => choosePreset(preset)}
                          className={`shrink-0 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                            isActive
                              ? "bg-mint-soft text-mint"
                              : "text-muted hover:bg-ink-hover hover:text-foreground"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          setViewMonth(
                            new Date(
                              viewMonth.getFullYear(),
                              viewMonth.getMonth() - 1,
                              1,
                            ),
                          )
                        }
                        className="rounded-lg p-1.5 text-muted hover:bg-ink-hover hover:text-foreground"
                        aria-label="Previous month"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <p className="text-sm font-medium text-foreground">
                        {viewMonth.toLocaleDateString("en-GB", {
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setViewMonth(
                            new Date(
                              viewMonth.getFullYear(),
                              viewMonth.getMonth() + 1,
                              1,
                            ),
                          )
                        }
                        className="rounded-lg p-1.5 text-muted hover:bg-ink-hover hover:text-foreground"
                        aria-label="Next month"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mb-1 grid grid-cols-7 gap-1">
                      {WEEKDAYS.map((day) => (
                        <div
                          key={day}
                          className="py-1 text-center text-[11px] font-medium text-muted"
                        >
                          {day}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {days.map((day, index) => {
                        if (!day) {
                          return <div key={`empty-${index}`} className="h-9" />;
                        }

                        const selectedDay = draft ? isSameDay(day, draft) : false;
                        const isToday = today ? isSameDay(day, today) : false;

                        return (
                          <button
                            key={day.toISOString()}
                            type="button"
                            onClick={() => chooseDay(day)}
                            className={`h-9 rounded-lg text-sm transition-colors ${
                              selectedDay
                                ? "bg-mint font-semibold text-on-accent"
                                : isToday
                                  ? "border border-mint/40 text-mint hover:bg-mint-soft"
                                  : "text-foreground hover:bg-ink-hover"
                            }`}
                          >
                            {day.getDate()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-ink-hover hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={applySelection}
                    className="rounded-lg bg-mint px-3 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
                  >
                    Apply · {draft ? formatLabel(draft, draftPreset) : "Today"}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
