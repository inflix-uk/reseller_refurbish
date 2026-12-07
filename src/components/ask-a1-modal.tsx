"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Banknote,
  FileText,
  Hash,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Paperclip,
  Plug,
  RotateCcw,
  Scale,
  ShoppingBag,
  X,
  type LucideIcon,
} from "lucide-react";
import { TOPICS, type Topic } from "@/lib/inbox-data";

const TOPIC_ICON: Record<Topic, LucideIcon> = {
  Payouts: Banknote,
  Listings: ListChecks,
  "Feature requests": Lightbulb,
  Policy: Scale,
  Returns: RotateCcw,
  "Order inquiry": ShoppingBag,
  Integrations: Plug,
  "Something else": HelpCircle,
};

const NEEDS_REF: Partial<Record<Topic, string>> = {
  Returns: "Return number, e.g. RTN-7612",
  "Order inquiry": "Order number, e.g. SF-202611-022565",
};

const MAX_FILES = 5;
const MAX_MB = 20;

export type AskPayload = { topic: Topic; question: string; ref?: string; files: string[] };

export function AskA1Modal({
  onClose,
  onSend,
  defaultTopic,
  defaultRef,
}: {
  onClose: () => void;
  onSend: (p: AskPayload) => void;
  defaultTopic?: Topic;
  defaultRef?: string;
}) {
  const [topic, setTopic] = useState<Topic | null>(defaultTopic ?? null);
  const [question, setQuestion] = useState("");
  const [ref, setRef] = useState(defaultRef ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const ready = topic && question.trim().length >= 5;

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setFileError(null);
    const next = [...files];
    for (const f of Array.from(list)) {
      if (!/^(image|video)\//.test(f.type) && f.type !== "application/pdf") {
        setFileError(`${f.name}: only photos, videos or PDFs.`);
        continue;
      }
      if (f.size > MAX_MB * 1024 * 1024) {
        setFileError(`${f.name} is over ${MAX_MB} MB.`);
        continue;
      }
      if (next.length >= MAX_FILES) {
        setFileError(`Up to ${MAX_FILES} files.`);
        break;
      }
      next.push(f);
    }
    setFiles(next);
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!ready || !topic) {
      if (topic) textRef.current?.focus();
      return;
    }
    onSend({ topic, question: question.trim(), ref: ref.trim() || undefined, files: files.map((f) => f.name) });
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="ask-title">
      <button type="button" aria-label="Close" onClick={onClose} className="drawer-scrim absolute inset-0 bg-black/65 backdrop-blur-sm" />

      <form
        onSubmit={send}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          addFiles(e.dataTransfer.files);
        }}
        className="menu-pop relative flex max-h-[92vh] w-full max-w-[520px] flex-col overflow-hidden rounded-2xl border border-border bg-ink-raised shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)]"
      >
        <div className="flex items-start gap-3 border-b border-border px-6 py-5">
          <div className="flex-1">
            <h2 id="ask-title" className="text-lg font-semibold text-foreground">Ask A1 a question</h2>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-muted">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
              </span>
              A1 usually answers within 1 working day.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold text-foreground">What is it about?</legend>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => {
                const Icon = TOPIC_ICON[t];
                const on = topic === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    aria-pressed={on}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-all ${
                      on ? "border-mint bg-mint text-on-accent shadow-[0_6px_16px_-8px_var(--mint)]" : "border-border text-foreground hover:border-foreground/25 hover:bg-ink-hover"
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${on ? "" : "text-muted"}`} />
                    {t}
                  </button>
                );
              })}
            </div>
            {tried && !topic && <p className="mt-2 text-xs text-danger">Pick a topic so we can route it to the right team.</p>}
          </fieldset>

          {topic && NEEDS_REF[topic] && (
            <label className="block space-y-2">
              <span className="text-sm font-semibold text-foreground">
                Reference <span className="font-normal text-muted">(optional)</span>
              </span>
              <span className="flex items-center gap-2 rounded-lg border border-border bg-ink px-3 focus-within:border-mint/60">
                <Hash className="h-4 w-4 text-muted" />
                <input value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} placeholder={NEEDS_REF[topic]} className="w-full bg-transparent py-2.5 font-mono text-sm text-foreground outline-none placeholder:font-sans placeholder:text-muted" />
              </span>
            </label>
          )}

          <label className="block space-y-2">
            <span className="flex items-center justify-between text-sm font-semibold text-foreground">
              Your question
              <span className="text-xs font-normal tabular-nums text-muted">{question.length}/2000</span>
            </span>
            <textarea
              ref={textRef}
              value={question}
              onChange={(e) => setQuestion(e.target.value.slice(0, 2000))}
              rows={4}
              placeholder={topic ? `Tell us about your ${topic.toLowerCase()} question…` : "Pick a topic, then tell us what’s up…"}
              className={`w-full resize-y rounded-lg border bg-ink px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-mint/60 ${
                tried && topic && !ready ? "border-danger/60" : "border-border"
              }`}
            />
            {tried && topic && !ready && <span className="text-xs text-danger">Add a few more words so A1 can help.</span>}
          </label>

          <div>
            <input ref={fileRef} type="file" multiple accept="image/*,video/*,application/pdf" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-mint/40 hover:bg-ink-hover"
            >
              <Paperclip className="h-4 w-4 text-muted" />
              Add photos, videos or PDFs
            </button>
            <span className="ml-2 text-xs text-muted">or drop them here · up to {MAX_FILES}, {MAX_MB} MB each</span>
            {fileError && <p className="mt-2 text-xs text-danger">{fileError}</p>}
            {files.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {files.map((f, i) => (
                  <li key={f.name + i} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-ink py-1 pl-2 pr-1 text-xs text-foreground">
                    <FileText className="h-3.5 w-3.5 text-muted" />
                    <span className="max-w-[160px] truncate">{f.name}</span>
                    <span className="text-muted">{(f.size / 1024 / 1024).toFixed(1)} MB</span>
                    <button type="button" onClick={() => setFiles((fs) => fs.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="rounded p-0.5 text-muted hover:bg-ink-hover hover:text-foreground">
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-ink-hover hover:text-foreground">
            Cancel
          </button>
          <button type="submit" className={`rounded-lg bg-mint px-5 py-2 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90 ${ready ? "" : "opacity-50"}`}>
            Send
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
