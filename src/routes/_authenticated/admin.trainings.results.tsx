import { Tx } from "@/lib/admin-i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { AdminPage, Field, Panel, selectCls } from "@/components/admin/AdminPage";
import { FeedbackSummary } from "@/components/admin/FeedbackSummary";
import { IndividualResults } from "@/components/results/IndividualResults";
import { fetchReports } from "@/lib/participant-results";
import { Button } from "@/components/ui/button";
import {
  courseOfKey,
  eventsQuery,
  eventTitle,
  feedbackQuery,
  packagesQuery,
  sortEvents,
} from "@/lib/training-data";

type Tab = "dashboard" | "individual" | "feedback";
const TABS: [Tab, string][] = [
  ["dashboard", "Test dashboard"],
  ["individual", "Individual results"],
  ["feedback", "Participant feedback"],
];

export const Route = createFileRoute("/_authenticated/admin/trainings/results")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => {
    const t = s["tab"];
    return t === "individual" || t === "feedback" || t === "dashboard" ? { tab: t } : {};
  },
  component: Results,
});

function Results() {
  const { data: events = [] } = useQuery(eventsQuery);
  const { data: packages = [] } = useQuery(packagesQuery);
  const { data: feedback = [], isLoading } = useQuery(feedbackQuery);
  const { tab = "dashboard" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [code, setCode] = useState("");
  const withFb = sortEvents(events).filter((e) => feedback.some((f) => f.event_code === e.code));
  // open the feedback on the latest event that has some, rather than a "choose an event" note
  useEffect(() => {
    if (!code && withFb[0]) setCode(withFb[0].code);
  }, [code, withFb]);
  const ev = events.find((e) => e.code === code);
  const course = courseOfKey(packages.find((p) => p.id === ev?.package_id)?.key);
  // feedback questions differ per course: "all events" groups by the course of the first event with feedback
  const rows = code ? feedback.filter((f) => f.event_code === code) : feedback;
  const dash = "/workshop/assessment/index.html";

  return (
    <AdminPage
      title="Results & feedback"
      description="Test results of all events and what participants said about the trainings."
      wide
    >
      <div
        role="tablist"
        aria-label="Results sections"
        className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1"
      >
        {TABS.map(([t, label]) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => navigate({ search: { tab: t }, replace: true })}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
          >
            <Tx>{label}</Tx>
            {t === "feedback" && feedback.length > 0 && (
              <span className="ml-1.5 opacity-80">({feedback.length})</span>
            )}
          </button>
        ))}
      </div>

      {tab === "dashboard" && (
        <Panel
          title="Test dashboard"
          description="Pre- and post-test analysis by event and participant code."
          actions={
            <Button asChild size="sm" variant="ghost">
              <a href={dash} target="_blank" rel="noopener">
                <ExternalLink />
                <Tx>New tab</Tx>
              </a>
            </Button>
          }
          bodyClassName="p-0"
        >
          <iframe
            src={dash}
            title="Test dashboard"
            className="h-[70vh] w-full rounded-b-xl bg-white"
          />
        </Panel>
      )}

      {tab === "individual" && <IndividualPanel />}

      {tab === "feedback" && (
        <Panel
          title="Participant feedback"
          actions={
            <Field label="" className="w-72">
              <select
                className={selectCls}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                aria-label="Event"
              >
                <option value="">All events ({feedback.length})</option>
                {withFb.map((e) => (
                  <option key={e.id} value={e.code}>
                    {eventTitle(e)} [{e.code}] ·{" "}
                    {feedback.filter((f) => f.event_code === e.code).length}
                  </option>
                ))}
              </select>
            </Field>
          }
        >
          {isLoading ? (
            <p className="text-muted-foreground">Loading…</p>
          ) : !code &&
            new Set(
              withFb.map((e) => courseOfKey(packages.find((p) => p.id === e.package_id)?.key)),
            ).size > 1 ? (
            <p className="text-sm text-muted-foreground">
              The questions differ between training packages, so choose an event to see its ratings.
              ({feedback.length} responses in all.)
            </p>
          ) : (
            <FeedbackSummary
              rows={rows}
              course={
                code
                  ? course
                  : courseOfKey(packages.find((p) => p.id === withFb[0]?.package_id)?.key)
              }
            />
          )}
        </Panel>
      )}
    </AdminPage>
  );
}

/** Trainers: the same results page a participant sees, for any participant with published results. */
function IndividualPanel() {
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["participant-reports"],
    queryFn: () => fetchReports(),
  });
  const [who, setWho] = useState("");
  // one entry per person (a person with two accounts has two identical rows)
  const people = Array.from(
    new Map(rows.map((r) => [`${r.event_id}:${r.data.cert}`, r])).values(),
  ).sort((a, b) => a.data.cert.localeCompare(b.data.cert));
  const row = people.find((r) => `${r.event_id}:${r.data.cert}` === who);
  return (
    <Panel
      title="Individual results"
      description="Each participant's learning curve, analytics, certificate and assessment report, as they see it on their My results page."
      actions={
        <Field label="" className="w-80">
          <select
            className={selectCls}
            value={who}
            onChange={(e) => setWho(e.target.value)}
            aria-label="Participant"
          >
            <option value="">
              {isLoading ? "Loading…" : `Choose a participant (${people.length})`}
            </option>
            {people.map((r) => (
              <option key={`${r.event_id}:${r.data.cert}`} value={`${r.event_id}:${r.data.cert}`}>
                {r.data.name} · {r.data.cert}
              </option>
            ))}
          </select>
        </Field>
      }
    >
      {row ? (
        <IndividualResults row={row} />
      ) : (
        <p className="text-muted-foreground">
          <Tx>Choose a participant to see their results.</Tx>
        </p>
      )}
    </Panel>
  );
}
