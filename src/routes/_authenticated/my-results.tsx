import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { IndividualResults } from "@/components/results/IndividualResults";
import { supabase } from "@/integrations/supabase/client";
import { fetchReports } from "@/lib/participant-results";

export const Route = createFileRoute("/_authenticated/my-results")({
  head: () => ({
    meta: [
      { title: "My results · AI for ALL" },
      { name: "description", content: "Your pre- and post-test results, learning curve, certificate and assessment report." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyResults,
});

function MyResults() {
  const { data: rows = [], isLoading, error } = useQuery({
    queryKey: ["my-results"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error("not-signed-in");
      return fetchReports(data.user.id);
    },
  });
  const [pick, setPick] = useState(0);
  const row = rows[pick];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl text-foreground">My results</h1>
        <div className="flex gap-3 text-sm">
          <Link to="/account" className="text-muted-foreground underline-offset-4 hover:underline">
            My account
          </Link>
          <a href="/" className="text-muted-foreground underline-offset-4 hover:underline">
            Home
          </a>
        </div>
      </div>
      {isLoading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : error ? (
        <p className="text-destructive">Your results could not be loaded. Please sign in again.</p>
      ) : !row ? (
        <div className="rounded-xl border bg-card p-6">
          <p className="text-foreground">No results yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Results, certificates and assessment reports appear here after the trainer publishes them for your training.
          </p>
        </div>
      ) : (
        <>
          {rows.length > 1 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {rows.map((r, i) => (
                <button
                  key={r.event_id}
                  type="button"
                  onClick={() => setPick(i)}
                  className={`rounded-full border px-3 py-1 text-sm ${i === pick ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}
                >
                  {r.data.cert}
                </button>
              ))}
            </div>
          )}
          <IndividualResults row={row} />
        </>
      )}
    </main>
  );
}
