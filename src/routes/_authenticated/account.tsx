import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { brandLine, useEventBrand } from "@/hooks/use-event-brand";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "मेरो खाता · AI for ALL" },
      { name: "description", content: "सहभागी खाता विवरण र साइन आउट" },
      { property: "og:title", content: "मेरो खाता · AI for ALL" },
      { property: "og:description", content: "सहभागी खाता विवरण र साइन आउट" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

const profileQuery = {
  queryKey: ["my-profile"],
  queryFn: async () => {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) throw new Error("not-signed-in");
    const { data, error } = await supabase
      .from("profiles")
      .select("full_name, role, status, created_at")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (error) throw error;
    return { email: userData.user.email ?? "", profile: data };
  },
};

const STATUS_LABELS: Record<string, string> = {
  pending: "स्वीकृति बाँकी",
  approved: "स्वीकृत",
  rejected: "अस्वीकृत",
};

function AccountPage() {
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery(profileQuery);
  const brand = useEventBrand("मेरो खाता · AI for ALL");

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    window.location.replace("/workshop/login.html");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-sm">
        <p className="text-sm text-muted-foreground">{brandLine(brand)}</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">मेरो खाता</h1>

        {isPending && <p className="mt-6 text-muted-foreground">लोड हुँदैछ…</p>}
        {error && (
          <p className="mt-6 text-sm font-medium text-destructive">
            खाता विवरण ल्याउन सकिएन। फेरि प्रयास गर्नुहोस्।
          </p>
        )}

        {data && (
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">नाम</dt>
              <dd className="font-medium text-foreground">
                {data.profile?.full_name ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">इमेल</dt>
              <dd className="font-medium text-foreground">{data.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">भूमिका</dt>
              <dd className="font-medium text-foreground">
                {data.profile?.role === "trainer" ? "प्रशिक्षक" : "सहभागी"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">स्थिति</dt>
              <dd className="font-medium text-foreground">
                {STATUS_LABELS[data.profile?.status ?? ""] ?? data.profile?.status ?? "—"}
              </dd>
            </div>
          </dl>
        )}

        {data && (
          <a
            href="/my-results"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            📊 मेरो नतिजा र प्रमाणपत्र (My results &amp; certificate)
          </a>
        )}

        {data && <ChangePassword />}

        <button
          type="button"
          onClick={handleSignOut}
          className="mt-8 w-full rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
        >
          साइन आउट
        </button>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          {data?.profile?.role === "trainer" && data.profile.status === "approved" ? (
            <a href="/admin/trainings" className="underline hover:text-foreground">
              ⌂ प्रशिक्षक गृहपृष्ठ
            </a>
          ) : (
            <a href="/workshop/index.html" className="underline hover:text-foreground">
              ⌂ गृहपृष्ठ (तालिम सामग्री)
            </a>
          )}
        </p>
      </div>
    </div>
  );
}

const inputCls =
  "mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground";

function ChangePassword() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pw !== pw2) {
      setMsg({ ok: false, text: "दुवै पासवर्ड मिलेनन्। (The two passwords do not match.)" });
      return;
    }
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) {
      setMsg({
        ok: false,
        text: /different|same/i.test(error.message)
          ? "नयाँ पासवर्ड पुरानोभन्दा फरक हुनुपर्छ। (Use a password different from the old one.)"
          : `पासवर्ड सुरक्षित हुन सकेन: ${error.message}`,
      });
      return;
    }
    setPw("");
    setPw2("");
    setMsg({ ok: true, text: "नयाँ पासवर्ड सुरक्षित भयो। (New password saved.)" });
  }

  return (
    <form onSubmit={submit} className="mt-8 border-t border-border pt-6">
      <h2 className="text-base font-semibold text-foreground">पासवर्ड बदल्नुहोस् (Change password)</h2>
      <label className="mt-3 block text-sm text-muted-foreground">
        नयाँ पासवर्ड (कम्तीमा ८ अक्षर)
        <input
          type="password"
          minLength={8}
          required
          autoComplete="new-password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          className={inputCls}
        />
      </label>
      <label className="mt-3 block text-sm text-muted-foreground">
        पासवर्ड फेरि टाइप गर्नुहोस् (Re-type password)
        <input
          type="password"
          minLength={8}
          required
          autoComplete="new-password"
          value={pw2}
          onChange={(e) => setPw2(e.target.value)}
          className={inputCls}
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
      >
        {busy ? "सुरक्षित हुँदैछ…" : "पासवर्ड सुरक्षित गर्नुहोस्"}
      </button>
      {msg && (
        <p className={`mt-3 text-sm font-medium ${msg.ok ? "text-emerald-600" : "text-destructive"}`} role="status">
          {msg.text}
        </p>
      )}
    </form>
  );
}
