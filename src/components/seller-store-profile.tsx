"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ExternalLink, ImagePlus, Info, Store } from "lucide-react";
import { api, API_URL, ApiError, getToken, media, STOREFRONT_URL } from "@/lib/api";
import { ROLE_LABEL, useSeller } from "@/components/seller-session";
import { SettingsTabs } from "@/components/seller-settings-tabs";
import { Button, Card, ErrorNote, Field, Loading, Page, PageHeader, inputCls } from "@/components/ui";

type Profile = {
  displayName: string;
  about: string;
  logo: string;
  returnPolicy: string;
  updatedAt: string | null;
  company: string;
  limits: { displayName: number; about: number; returnPolicy: number };
};

async function sendLogo(file: File): Promise<{ profile: Profile }> {
  const form = new FormData();
  form.append("logo", file);
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/seller/store-profile/logo`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.message || "Upload failed.", res.status);
  return data;
}

const textareaCls = `${inputCls} min-h-[110px] resize-y leading-relaxed`;

export function SellerStoreProfile() {
  const { permissions, role, seller } = useSeller();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<{ profile: Profile }>("/seller/store-profile")
      .then((r) => {
        setError("");
        setProfile(r.profile);
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  return (
    <Page>
      <PageHeader title="Settings" sub="What buyers see on your store page" />
      <SettingsTabs />
      {error && !profile ? <ErrorNote message={error} onRetry={load} /> : null}
      {!profile && !error ? <Loading /> : null}
      {profile ? (
        permissions.settings ? (
          <ProfileForm profile={profile} onSaved={setProfile} sellerId={seller?._id || ""} />
        ) : (
          <p className="flex max-w-3xl items-start gap-2 rounded-xl border border-border bg-ink-raised px-4 py-3 text-sm text-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
            Your role ({ROLE_LABEL[role]}) can&apos;t change the store profile. Ask the account owner.
          </p>
        )
      ) : null}
    </Page>
  );
}

function ProfileForm({ profile, onSaved, sellerId }: { profile: Profile; onSaved: (p: Profile) => void; sellerId: string }) {
  const [f, setF] = useState({ displayName: profile.displayName, about: profile.about, returnPolicy: profile.returnPolicy });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [logoMsg, setLogoMsg] = useState("");
  const L = profile.limits;

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ profile: Profile }>("/seller/store-profile", { method: "PUT", body: f });
      onSaved(r.profile);
      setF({ displayName: r.profile.displayName, about: r.profile.about, returnPolicy: r.profile.returnPolicy });
      setMsg({ ok: true, text: "Saved. Buyers see the changes straight away." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Could not save." });
    } finally {
      setBusy(false);
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    setLogoMsg("");
    if (file.size > 2 * 1024 * 1024) {
      setLogoMsg("The logo can be up to 2 MB.");
      return;
    }
    setLogoBusy(true);
    try {
      onSaved((await sendLogo(file)).profile);
    } catch (e) {
      setLogoMsg(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setLogoBusy(false);
    }
  }

  async function removeLogo() {
    setLogoMsg("");
    setLogoBusy(true);
    try {
      onSaved((await api<{ profile: Profile }>("/seller/store-profile/logo", { method: "DELETE" })).profile);
    } catch (e) {
      setLogoMsg(e instanceof Error ? e.message : "Could not remove.");
    } finally {
      setLogoBusy(false);
    }
  }

  const name = f.displayName.trim() || profile.company;
  const count = (k: keyof typeof f) => `${f[k].length}/${L[k]}`;

  return (
    <div className="grid max-w-3xl gap-6">
      <Card className="p-6">
        <h2 className="text-base font-semibold text-foreground">Logo</h2>
        <p className="mt-0.5 text-sm text-muted">Square works best. JPG, PNG or WebP, up to 2 MB. We resize it to 512 px.</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-xl border border-border bg-ink">
            {profile.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={media(profile.logo)} alt={`${name} logo`} className="h-full w-full object-contain" />
            ) : (
              <Store className="h-7 w-7 text-muted" aria-hidden />
            )}
          </div>
          <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3.5 py-2 text-sm font-medium text-foreground hover:bg-ink-hover ${logoBusy ? "pointer-events-none opacity-60" : ""}`}>
            <ImagePlus className="h-4 w-4" />
            {logoBusy ? "Uploading…" : profile.logo ? "Change logo" : "Upload logo"}
            <input
              type="file"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Upload logo"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                void upload(file);
              }}
            />
          </label>
          {profile.logo ? (
            <Button type="button" variant="ghost" onClick={removeLogo} disabled={logoBusy}>
              Remove
            </Button>
          ) : null}
          {logoMsg ? <p role="alert" className="text-sm text-danger">{logoMsg}</p> : null}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold text-foreground">Store details</h2>
        <p className="mt-0.5 text-sm text-muted">Plain text. Shown on your store page and next to “Sold by” on product pages.</p>
        <form onSubmit={save} className="mt-5 grid gap-4" noValidate>
          <Field label={`Store name (${count("displayName")})`} htmlFor="sp-name" hint={`Leave empty to use your company name, “${profile.company}”.`}>
            <input id="sp-name" maxLength={L.displayName} value={f.displayName} onChange={(e) => setF((x) => ({ ...x, displayName: e.target.value }))} className={inputCls} placeholder={profile.company} />
          </Field>
          <Field label={`About your store (${count("about")})`} htmlFor="sp-about" hint="Who you are, what you sell and how you grade and test devices.">
            <textarea id="sp-about" maxLength={L.about} value={f.about} onChange={(e) => setF((x) => ({ ...x, about: e.target.value }))} className={textareaCls} />
          </Field>
          <Field
            label={`Return policy (${count("returnPolicy")})`}
            htmlFor="sp-returns"
            hint="Your own terms on top of the Refurb Market returns policy. You can't offer less than the marketplace policy."
          >
            <textarea id="sp-returns" maxLength={L.returnPolicy} value={f.returnPolicy} onChange={(e) => setF((x) => ({ ...x, returnPolicy: e.target.value }))} className={`${textareaCls} min-h-[140px]`} />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" busy={busy}>
              Save store details
            </Button>
            {sellerId ? (
              <a
                href={`${STOREFRONT_URL}/sellers/${sellerId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-mint hover:underline"
              >
                View your store <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
            {msg ? <p className={`text-sm ${msg.ok ? "text-mint" : "text-danger"}`}>{msg.text}</p> : null}
          </div>
        </form>
      </Card>
    </div>
  );
}
