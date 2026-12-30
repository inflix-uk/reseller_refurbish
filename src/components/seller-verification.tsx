"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Circle, FileText, Info, Upload } from "lucide-react";
import { api, API_URL, ApiError, getToken } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { ROLE_LABEL, useSeller } from "@/components/seller-session";
import { SettingsTabs } from "@/components/seller-settings-tabs";
import { Button, Card, ErrorNote, Field, Loading, Page, PageHeader, Pill, inputCls } from "@/components/ui";

type DocKind = "id" | "address" | "company" | "vat" | "other";
type Doc = { id: string; kind: DocKind; label: string; name: string; mime: string; size: number; status: "pending" | "accepted" | "rejected"; note: string; uploadedAt: string };
type Address = { street: string; city: string; region: string; zip: string; country: string };
export type VerificationStatus = "not_started" | "in_progress" | "submitted" | "needs_info" | "verified";
type Verification = {
  status: VerificationStatus;
  companyNumber: string;
  vatNumber: string;
  businessAddress: Address;
  contactPhone: string;
  documents: Doc[];
  submittedAt: string | null;
  reviewedAt: string | null;
  note: string;
  history: { status: string; note: string; by: string; at: string }[];
  checklist: { key: string; label: string; required: boolean; done: boolean }[];
  readyToSubmit: boolean;
};
type Res = { verification: Verification; registered: { company: string; phone: string; address: Address } };

export const VERIFICATION_LABEL: Record<VerificationStatus, { text: string; tone: "mint" | "brass" | "danger" | "muted" }> = {
  not_started: { text: "Not started", tone: "muted" },
  in_progress: { text: "In progress", tone: "brass" },
  submitted: { text: "Waiting for review", tone: "brass" },
  needs_info: { text: "Needs info", tone: "danger" },
  verified: { text: "Verified", tone: "mint" },
};

const DOCS: { kind: DocKind; label: string; help: string; optional?: boolean }[] = [
  { kind: "company", label: "Certificate of incorporation", help: "From Companies House (or your country's company register)." },
  { kind: "id", label: "Photo ID of a director or owner", help: "Passport or driving licence." },
  { kind: "address", label: "Proof of business address", help: "Utility bill, bank statement or lease from the last 3 months." },
  { kind: "vat", label: "VAT registration certificate", help: "Only if you are VAT registered.", optional: true },
  { kind: "other", label: "Other documents", help: "Anything else our seller team asked for.", optional: true },
];

const size = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Multipart upload with the seller token (api() only sends JSON). */
async function uploadFile(kind: DocKind, file: File): Promise<Res> {
  const form = new FormData();
  form.append("kind", kind);
  form.append("file", file);
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/seller/verification/documents`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.message || "Upload failed.", res.status);
  return data as Res;
}

/** Open a private document in a new tab (fetched with the token, shown from a blob URL). */
async function openDocument(doc: Doc) {
  const token = getToken();
  const res = await fetch(`${API_URL}/seller/verification/documents/${doc.id}/file`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new ApiError("Could not open the file.", res.status);
  const url = URL.createObjectURL(await res.blob());
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function SellerVerification() {
  const { permissions, role } = useSeller();
  return (
    <Page>
      <PageHeader title="Settings" sub="Business verification" />
      <SettingsTabs />
      {permissions.settings ? (
        <VerificationBody />
      ) : (
        <p className="flex max-w-3xl items-start gap-2 rounded-xl border border-border bg-ink-raised px-4 py-3 text-sm text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
          Your role ({ROLE_LABEL[role]}) can&apos;t see the business verification. Ask the account owner.
        </p>
      )}
    </Page>
  );
}

function VerificationBody() {
  const [data, setData] = useState<Res | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api<Res>("/seller/verification")
      .then((r) => {
        setError("");
        setData(r);
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (error && !data) return <ErrorNote message={error} onRetry={load} />;
  if (!data) return <Loading />;
  return <VerificationForm data={data} onChange={setData} />;
}

function VerificationForm({ data, onChange }: { data: Res; onChange: (r: Res) => void }) {
  const v = data.verification;
  const locked = v.status === "submitted";
  const label = VERIFICATION_LABEL[v.status] || VERIFICATION_LABEL.not_started;
  const required = v.checklist.filter((c) => c.required);
  const done = required.filter((c) => c.done).length;
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit() {
    setSubmitBusy(true);
    setSubmitMsg(null);
    try {
      onChange(await api<Res>("/seller/verification/submit", { method: "POST" }));
      setSubmitMsg({ ok: true, text: "Sent for review. We'll email you when it's checked." });
    } catch (e) {
      setSubmitMsg({ ok: false, text: e instanceof Error ? e.message : "Could not send." });
    } finally {
      setSubmitBusy(false);
    }
  }

  return (
    <div className="grid max-w-3xl gap-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">Verification status</h2>
            <p className="mt-0.5 text-sm text-muted">
              {v.status === "verified"
                ? `Your business was verified${v.reviewedAt ? ` on ${dateTime(v.reviewedAt)}` : ""}. Buyers see a verified badge on your store.`
                : v.status === "submitted"
                  ? `Sent for review${v.submittedAt ? ` on ${dateTime(v.submittedAt)}` : ""}. We usually check within 2 working days.`
                  : `${done} of ${required.length} required items done.`}
            </p>
          </div>
          <Pill tone={label.tone}>{label.text}</Pill>
        </div>
        {v.status === "needs_info" && v.note ? (
          <p role="status" className="mt-4 rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-sm text-danger">
            <b>We need more information:</b> {v.note}
          </p>
        ) : null}
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {v.checklist.map((c) => (
            <li key={c.key} className="flex items-center gap-2 text-sm">
              {c.done ? <Check className="h-4 w-4 shrink-0 text-mint" /> : <Circle className="h-4 w-4 shrink-0 text-muted" />}
              <span className={c.done ? "text-foreground" : "text-muted"}>
                {c.label}
                {!c.required ? " (optional)" : ""}
              </span>
            </li>
          ))}
        </ul>
        {v.status !== "verified" && v.status !== "submitted" ? (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button type="button" onClick={submit} busy={submitBusy} disabled={!v.readyToSubmit}>
              Send for review
            </Button>
            {!v.readyToSubmit ? <p className="text-xs text-muted">Complete the required items first.</p> : null}
            {submitMsg ? <p className={`text-sm ${submitMsg.ok ? "text-mint" : "text-danger"}`}>{submitMsg.text}</p> : null}
          </div>
        ) : submitMsg ? (
          <p className={`mt-4 text-sm ${submitMsg.ok ? "text-mint" : "text-danger"}`}>{submitMsg.text}</p>
        ) : null}
        {v.status === "verified" ? (
          <p className="mt-4 flex items-start gap-2 text-xs text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Changing these details or files sends your business for review again.
          </p>
        ) : null}
      </Card>

      <Details data={data} locked={locked} onChange={onChange} />
      <Documents v={v} locked={locked} onChange={onChange} />
    </div>
  );
}

function Details({ data, locked, onChange }: { data: Res; locked: boolean; onChange: (r: Res) => void }) {
  const v = data.verification;
  const start = v.businessAddress?.street ? v.businessAddress : data.registered.address;
  const [f, setF] = useState({
    companyNumber: v.companyNumber,
    vatNumber: v.vatNumber,
    contactPhone: v.contactPhone || data.registered.phone || "",
    street: start?.street || "",
    city: start?.city || "",
    region: start?.region || "",
    zip: start?.zip || "",
    country: start?.country || "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<Res>("/seller/verification", {
        method: "PUT",
        body: {
          companyNumber: f.companyNumber,
          vatNumber: f.vatNumber,
          contactPhone: f.contactPhone,
          businessAddress: { street: f.street, city: f.city, region: f.region, zip: f.zip, country: f.country },
        },
      });
      onChange(r);
      setF((x) => ({ ...x, companyNumber: r.verification.companyNumber, vatNumber: r.verification.vatNumber }));
      setMsg({ ok: true, text: "Saved." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not save." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-foreground">Company details</h2>
      <p className="mt-0.5 text-sm text-muted">As registered with Companies House. Only the Refurb Market team sees these.</p>
      <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Company registration number" htmlFor="k-co" hint="e.g. 01234567 or SC123456">
          <input id="k-co" value={f.companyNumber} onChange={set("companyNumber")} className={inputCls} disabled={locked} autoComplete="off" />
        </Field>
        <Field label="VAT number (optional)" htmlFor="k-vat" hint="e.g. GB123456789">
          <input id="k-vat" value={f.vatNumber} onChange={set("vatNumber")} className={inputCls} disabled={locked} autoComplete="off" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Registered business address" htmlFor="k-st">
            <input id="k-st" value={f.street} onChange={set("street")} className={inputCls} disabled={locked} />
          </Field>
        </div>
        <Field label="City" htmlFor="k-ci">
          <input id="k-ci" value={f.city} onChange={set("city")} className={inputCls} disabled={locked} />
        </Field>
        <Field label="Postcode" htmlFor="k-zip">
          <input id="k-zip" value={f.zip} onChange={set("zip")} className={inputCls} disabled={locked} />
        </Field>
        <Field label="County / region" htmlFor="k-re">
          <input id="k-re" value={f.region} onChange={set("region")} className={inputCls} disabled={locked} />
        </Field>
        <Field label="Country" htmlFor="k-cn">
          <input id="k-cn" value={f.country} onChange={set("country")} className={inputCls} disabled={locked} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Contact phone" htmlFor="k-ph" hint="Our seller team calls this number if something needs checking.">
            <input id="k-ph" type="tel" value={f.contactPhone} onChange={set("contactPhone")} className={inputCls} disabled={locked} />
          </Field>
        </div>
        {locked ? (
          <p className="text-xs text-muted sm:col-span-2">Waiting for review: you can change these once it has been checked.</p>
        ) : (
          <div className="flex items-center gap-3 sm:col-span-2">
            <Button type="submit" busy={busy}>
              Save company details
            </Button>
            {msg ? <p className={`text-sm ${msg.ok ? "text-mint" : "text-danger"}`}>{msg.text}</p> : null}
          </div>
        )}
      </form>
    </Card>
  );
}

function Documents({ v, locked, onChange }: { v: Verification; locked: boolean; onChange: (r: Res) => void }) {
  const [busy, setBusy] = useState<DocKind | "">("");
  const [msg, setMsg] = useState<{ kind: DocKind; text: string } | null>(null);
  const [confirmId, setConfirmId] = useState("");

  async function upload(kind: DocKind, file?: File) {
    if (!file) return;
    setMsg(null);
    if (file.size > 8 * 1024 * 1024) {
      setMsg({ kind, text: "Files can be up to 8 MB." });
      return;
    }
    setBusy(kind);
    try {
      onChange(await uploadFile(kind, file));
    } catch (e) {
      setMsg({ kind, text: e instanceof Error ? e.message : "Upload failed." });
    } finally {
      setBusy("");
    }
  }

  async function remove(doc: Doc) {
    setMsg(null);
    try {
      onChange(await api<Res>(`/seller/verification/documents/${doc.id}`, { method: "DELETE" }));
    } catch (e) {
      setMsg({ kind: doc.kind, text: e instanceof Error ? e.message : "Could not remove." });
    } finally {
      setConfirmId("");
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-foreground">Documents</h2>
      <p className="mt-0.5 text-sm text-muted">PDF, JPG, PNG or WebP, up to 8 MB each. Private: only you and the Refurb Market seller team can open them.</p>
      <ul className="mt-5 divide-y divide-border">
        {DOCS.filter((d) => !d.optional || d.kind === "other" || v.vatNumber || v.documents.some((x) => x.kind === d.kind)).map((d) => {
          const files = v.documents.filter((x) => x.kind === d.kind);
          const ok = files.some((x) => x.status !== "rejected");
          return (
            <li key={d.kind} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                    {ok ? <Check className="h-4 w-4 text-mint" /> : <Circle className="h-4 w-4 text-muted" />}
                    {d.label}
                    {d.optional ? <span className="text-xs font-normal text-muted">optional</span> : null}
                  </p>
                  <p className="ml-6 text-xs text-muted">{d.help}</p>
                </div>
                {!locked ? (
                  <label
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-ink-hover ${busy ? "pointer-events-none opacity-60" : ""}`}
                  >
                    <Upload className="h-4 w-4" />
                    {busy === d.kind ? "Uploading…" : files.length ? "Add another" : "Upload"}
                    <input
                      type="file"
                      className="sr-only"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      aria-label={`Upload ${d.label}`}
                      data-kind={d.kind}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        void upload(d.kind, file);
                      }}
                    />
                  </label>
                ) : null}
              </div>
              {files.length ? (
                <ul className="ml-6 mt-3 grid gap-2">
                  {files.map((x) => (
                    <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ink px-3 py-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-muted" />
                        <span className="truncate">{x.name}</span>
                        <span className="text-xs text-muted">{size(x.size)}</span>
                        {x.status === "accepted" ? <Pill tone="mint">Accepted</Pill> : null}
                        {x.status === "rejected" ? <Pill tone="danger">Not accepted</Pill> : null}
                      </span>
                      <span className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDocument(x).catch((e) => setMsg({ kind: x.kind, text: e.message }))}
                          className="text-xs font-medium text-mint hover:underline"
                        >
                          View
                        </button>
                        {!locked ? (
                          confirmId === x.id ? (
                            <>
                              <button type="button" onClick={() => remove(x)} className="text-xs font-medium text-danger hover:underline">
                                Remove file
                              </button>
                              <button type="button" onClick={() => setConfirmId("")} className="text-xs text-muted hover:underline">
                                Keep
                              </button>
                            </>
                          ) : (
                            <button type="button" onClick={() => setConfirmId(x.id)} className="text-xs text-muted hover:text-danger hover:underline">
                              Remove
                            </button>
                          )
                        ) : null}
                      </span>
                      {x.status === "rejected" && x.note ? <p className="w-full text-xs text-danger">{x.note}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {msg?.kind === d.kind ? (
                <p role="alert" className="ml-6 mt-2 text-xs text-danger">
                  {msg.text}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
