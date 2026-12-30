"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { api, setToken } from "@/lib/api";
import { LampToggle } from "@/components/lamp-toggle";
import { Button, ErrorNote, Field, Loading, inputCls } from "@/components/ui";

/** Forgot password, reset password and accept invite: pages outside the signed-in dashboard. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AuthShell({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh w-full flex-1 flex-col">
      <div className="flex h-14 items-center justify-between px-6">
        <Link href="/login" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-xs font-semibold text-on-accent">RM</span>
          <span className="text-sm font-semibold text-foreground">Seller Dashboard</span>
        </Link>
        <LampToggle />
      </div>
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="animate-fade-up w-full max-w-sm">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
          {sub ? <p className="mt-1.5 text-sm text-muted">{sub}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <p className="px-6 pb-6 text-center text-xs text-muted">
        <Link href="/login" className="inline-flex items-center gap-1 font-medium text-mint hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>
      </p>
    </div>
  );
}

function Done({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="flex gap-3 rounded-xl border border-mint/30 bg-mint-soft/40 px-4 py-3 text-sm text-foreground">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
      <div>{children}</div>
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete = "new-password" }: { id: string; value: string; onChange: (v: string) => void; autoComplete?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputCls} pr-10`}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute top-1/2 right-3 -translate-y-1/2 text-muted hover:text-foreground"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function checkPasswords(a: string, b: string) {
  if (a.length < 8) return "Password must be at least 8 characters.";
  if (a !== b) return "The passwords don't match.";
  return "";
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!EMAIL.test(email.trim())) return setError("Enter a valid email address.");
    setBusy(true);
    try {
      const r = await api<{ message: string }>("/seller/forgot-password", { method: "POST", body: { email: email.trim() }, auth: false });
      setSent(r.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Forgot password" sub="Enter the email you sign in with. We'll send you a link to set a new password.">
      {sent ? (
        <Done>
          <p>{sent}</p>
          <p className="mt-1 text-muted">Check your spam folder if it doesn&apos;t arrive in a few minutes.</p>
        </Done>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email" htmlFor="fp-email">
            <input id="fp-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          </Field>
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          <Button type="submit" busy={busy} className="w-full">
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = checkPasswords(password, again);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const r = await api<{ message: string }>("/seller/reset-password", { method: "POST", body: { token, password }, auth: false });
      setDone(r.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthShell title="Reset password">
        <ErrorNote message="This reset link is not complete. Open the link from the email again, or ask for a new one." />
        <Link href="/forgot-password" className="mt-4 inline-block text-sm font-medium text-mint hover:underline">
          Ask for a new link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set a new password" sub="Choose a password with at least 8 characters.">
      {done ? (
        <Done>
          <p>{done}</p>
          <Link href="/login" className="mt-2 inline-block font-medium text-mint hover:underline">
            Sign in
          </Link>
        </Done>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="New password" htmlFor="rp-new">
            <PasswordInput id="rp-new" value={password} onChange={setPassword} />
          </Field>
          <Field label="Type it again" htmlFor="rp-again">
            <PasswordInput id="rp-again" value={again} onChange={setAgain} />
          </Field>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}{" "}
              {/expired|not valid/.test(error) ? (
                <Link href="/forgot-password" className="font-medium underline">
                  Ask for a new link
                </Link>
              ) : null}
            </p>
          ) : null}
          <Button type="submit" busy={busy} className="w-full">
            Save password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

type Invite = { email: string; name: string; role: "owner" | "manager" | "staff"; company: string };
const ROLE: Record<Invite["role"], string> = { owner: "Owner", manager: "Manager", staff: "Staff" };

export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [loadError, setLoadError] = useState(token ? "" : "This invite link is not complete. Open the link from the email again.");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    if (!token) return;
    let live = true;
    api<{ invite: Invite }>(`/seller/invite?token=${encodeURIComponent(token)}`, { auth: false })
      .then((r) => {
        if (!live) return;
        setInvite(r.invite);
        setName(r.invite.name || "");
      })
      .catch((e) => live && setLoadError(e instanceof Error ? e.message : "Could not load the invite."));
    return () => {
      live = false;
    };
  }, [token]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = checkPasswords(password, again);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const r = await api<{ message: string; token?: string }>("/seller/invite/accept", {
        method: "POST",
        body: { token, name: name.trim(), password },
        auth: false,
      });
      if (r.token) {
        setToken(r.token);
        router.push("/");
        return;
      }
      setDone(r.message);
      setBusy(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Join the team"
      sub={invite ? `${invite.company || "A seller"} invited you to their Refurb Market seller dashboard as ${ROLE[invite.role]}.` : undefined}
    >
      {loadError ? <ErrorNote message={loadError} /> : null}
      {!invite && !loadError ? <Loading label="Checking your invite" /> : null}
      {done ? (
        <Done>
          <p>{done}</p>
        </Done>
      ) : null}
      {invite && !done ? (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email" htmlFor="ai-email">
            <input id="ai-email" value={invite.email} readOnly className={`${inputCls} opacity-70`} />
          </Field>
          <Field label="Your name" htmlFor="ai-name">
            <input id="ai-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Password" htmlFor="ai-pw" hint="At least 8 characters. You'll use it to sign in.">
            <PasswordInput id="ai-pw" value={password} onChange={setPassword} />
          </Field>
          <Field label="Type it again" htmlFor="ai-again">
            <PasswordInput id="ai-again" value={again} onChange={setAgain} />
          </Field>
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          <Button type="submit" busy={busy} className="w-full">
            Accept and sign in
          </Button>
        </form>
      ) : null}
    </AuthShell>
  );
}
