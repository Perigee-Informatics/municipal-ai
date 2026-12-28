import { useQuery } from "@tanstack/react-query";
import { Award, Download, FileText } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import {
  derive,
  fetchEventCode,
  fetchSummary,
  type ReportRow,
  type ResultsSummary,
  type TestResult,
} from "@/lib/participant-results";

const NAVY = "#1c3a66";
const GOLD = "#b8923a";
const GREY = "#9aa5b4";

/** One participant's results for one event: scores, learning curve, topics, group, questions, downloads. */
export function IndividualResults({ row }: { row: ReportRow }) {
  const { data: summary, isLoading, error } = useQuery({
    queryKey: ["results-summary", row.event_id],
    queryFn: async () => fetchSummary(await fetchEventCode(row.event_id)),
    staleTime: 10 * 60_000,
  });
  if (isLoading) return <p className="text-muted-foreground">Loading results…</p>;
  if (error || !summary) return <p className="text-destructive">The results could not be loaded. Please try again later.</p>;
  return <ResultsBody row={row} s={summary} />;
}

function ResultsBody({ row, s }: { row: ReportRow; s: ResultsSummary }) {
  const d = row.data;
  const x = derive(d, s);
  const g = s.group;

  const curve = [
    { test: "Pre-test", you: d.pre?.s ?? null, group: g.pre.avg, low: g.pre.min, high: g.pre.max },
    { test: "Post-test", you: d.post?.s ?? null, group: g.post.avg, low: g.post.min, high: g.post.max },
  ];
  const topics = s.topics.map((t) => ({
    topic: t,
    pre: x.topicPct(d.pre, t),
    post: x.topicPct(d.post, t),
    group: g.post.per_topic[t],
  }));
  const dist = g.post.dist.map((n, score) => ({ score: String(score), people: n, you: d.post?.s === score }));

  let summaryText: string;
  if (d.pre && d.post) {
    const ch = x.gain ?? 0;
    summaryText =
      ch > 0
        ? `You improved by ${ch} point${ch === 1 ? "" : "s"}, from ${d.pre.s} to ${d.post.s} out of 10. The group improved by ${g.paired_gain} points on average.`
        : ch === 0
          ? `Your score stayed at ${d.post.s} out of 10. The group improved by ${g.paired_gain} points on average.`
          : `Your score went from ${d.pre.s} to ${d.post.s} out of 10. The group improved by ${g.paired_gain} points on average; the questions under "To review" show where to look again.`;
  } else if (d.post) {
    summaryText = `You scored ${d.post.s} out of 10 in the post-test (group average ${g.post.avg}). There is no pre-test to compare with.`;
  } else if (d.pre) {
    summaryText = `You scored ${d.pre.s} out of 10 in the pre-test (group average ${g.pre.avg}). You did not take the post-test, so the learning gain cannot be measured.`;
  } else {
    summaryText = "No test results were recorded.";
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{s.event}</p>
          <h2 className="font-serif text-2xl text-foreground">{d.name}</h2>
          <p className="text-sm text-muted-foreground">
            {s.date} · {s.place} · Certificate {d.cert}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {row.certificate_url && (
            <Button asChild>
              <a href={row.certificate_url} download>
                <Award />
                Certificate (PDF)
              </a>
            </Button>
          )}
          {row.report_url && (
            <Button asChild variant="outline">
              <a href={row.report_url} download>
                <FileText />
                Assessment report (PDF)
              </a>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Pre-test" value={d.pre ? `${d.pre.s}/10` : "–"} sub={d.pre ? `${d.pre.m} min` : "not taken"} />
        <Stat label="Post-test" value={d.post ? `${d.post.s}/10` : "–"} sub={d.post ? `${d.post.m} min` : "not taken"} strong />
        <Stat
          label="Change"
          value={x.gain === null ? "–" : `${x.gain > 0 ? "+" : ""}${x.gain}`}
          sub={x.gain === null ? "needs both tests" : "points, pre to post"}
        />
        <Stat
          label="Learning gain"
          value={x.normGain === null ? "–" : `${x.normGain}%`}
          sub={x.normGain === null ? (d.pre?.s === 10 ? "full marks before" : "needs both tests") : "of the room left to improve"}
        />
        <Stat
          label="Group comparison"
          value={x.latest ? `${x.latest.p}%` : "–"}
          sub={x.latestKind ? `of the group scored lower (${x.latestKind}-test)` : ""}
        />
      </div>
      <p className="text-sm text-foreground">{summaryText}</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <Box title="Your learning curve" note="Your score before and after the training, against the group average.">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={curve} margin={{ top: 22, right: 24, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="test" tick={{ fontSize: 12 }} padding={{ left: 40, right: 40 }} />
              <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v: number, n: string) => [`${v}/10`, n === "you" ? "You" : "Group average"]} />
              <Legend formatter={(v) => (v === "you" ? "You" : "Group average")} />
              <Line dataKey="group" stroke={GREY} strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 4 }} isAnimationActive={false} />
              <Line
                dataKey="you"
                stroke={NAVY}
                strokeWidth={3.5}
                dot={{ r: 6, fill: NAVY }}
                connectNulls={false}
                isAnimationActive={false}
                label={{ position: "top", fontSize: 12, fill: NAVY, formatter: (v: number) => (v == null ? "" : `${v}/10`) }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Box>

        <Box title="By topic" note="Share of questions right in each topic. Thin bar: the group's post-test average.">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={topics} layout="vertical" margin={{ top: 4, right: 16, left: 24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="topic" width={120} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => (v == null ? "–" : `${v}%`)} />
              <Legend />
              {d.pre && <Bar dataKey="pre" name="Pre-test" fill={GOLD} fillOpacity={0.75} barSize={7} isAnimationActive={false} />}
              {d.post && <Bar dataKey="post" name="Post-test" fill={NAVY} barSize={7} isAnimationActive={false} />}
              <Bar dataKey="group" name="Group (post)" fill={GREY} barSize={3} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </Box>

        <Box title="Where you stand in the group" note="How many people got each post-test score. The dark bar is you.">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dist} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="score" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v: number) => [v, "people"]} labelFormatter={(l) => `Score ${l}/10`} />
              <Bar dataKey="people" isAnimationActive={false} radius={[3, 3, 0, 0]}>
                {dist.map((b) => (
                  <Cell key={b.score} fill={b.you ? NAVY : "#c9d3e1"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Box>

        <Box title="The group at a glance">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-1.5" />
                <th className="py-1.5">Pre-test</th>
                <th className="py-1.5">Post-test</th>
              </tr>
            </thead>
            <tbody>
              <GRow label="People who took it" a={g.pre.n} b={g.post.n} />
              <GRow label="Average score" a={`${g.pre.avg}/10`} b={`${g.post.avg}/10`} />
              <GRow label="Middle score (median)" a={`${g.pre.median}/10`} b={`${g.post.median}/10`} />
              <GRow label="Lowest – highest" a={`${g.pre.min}–${g.pre.max}`} b={`${g.post.min}–${g.post.max}`} />
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">
            {g.paired_n} people took both tests; on average they gained {g.paired_gain} points.
          </p>
        </Box>
      </div>

      <Box title="Question by question">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-1.5 pr-2">#</th>
                <th className="py-1.5 pr-2">Question and correct answer</th>
                <th className="py-1.5 pr-2">Topic</th>
                <th className="py-1.5 pr-2 text-center">Pre</th>
                <th className="py-1.5 pr-2 text-center">Post</th>
                <th className="py-1.5 text-center">Group right (post)</th>
              </tr>
            </thead>
            <tbody>
              {s.questions.map((q, i) => (
                <tr key={q.id} className="border-b border-border/60 align-top">
                  <td className="py-2 pr-2">{i + 1}</td>
                  <td className="py-2 pr-2">
                    {q.q}
                    <div className="text-xs text-muted-foreground">Answer: {q.o[d.k[i] ?? 0]}</div>
                  </td>
                  <td className="py-2 pr-2 text-muted-foreground">{q.topic}</td>
                  <td className="py-2 pr-2 text-center"><Mark ok={x.correct(d.pre, i)} /></td>
                  <td className="py-2 pr-2 text-center"><Mark ok={x.correct(d.post, i)} /></td>
                  <td className="py-2 text-center">{g.post.per_q[String(q.id)]}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Box>

      <div className="grid gap-4 md:grid-cols-2">
        <Box title="Strengths">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {x.strengths.length ? (
              x.strengths.map((t) => (
                <li key={t}>
                  {t}: all questions right in the {x.latestKind}-test.
                </li>
              ))
            ) : (
              <li>Keep practising: no topic was fully right yet.</li>
            )}
          </ul>
        </Box>
        <Box title="To review">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {x.review.length ? (
              x.review.map((r) => (
                <li key={r.n}>
                  <b>{r.topic}:</b> {r.q} <span className="text-emerald-700 dark:text-emerald-400">→ {r.right}</span>
                </li>
              ))
            ) : (
              <li>None: every question was right. Excellent.</li>
            )}
          </ul>
        </Box>
      </div>

      <p className="text-xs text-muted-foreground">
        The same 10 questions were asked before and after the training. Learning gain = (post − pre) ÷ (10 − pre). Group comparison =
        share of participants who scored lower. {attemptsNote(d.pre, d.post)} These results are visible only to you and the trainers.
      </p>
      {(row.certificate_url || row.report_url) && (
        <div className="flex flex-wrap gap-2">
          {row.certificate_url && (
            <Button asChild variant="ghost" size="sm">
              <a href={row.certificate_url} target="_blank" rel="noopener">
                <Download />
                Open certificate
              </a>
            </Button>
          )}
          {row.report_url && (
            <Button asChild variant="ghost" size="sm">
              <a href={row.report_url} target="_blank" rel="noopener">
                <Download />
                Open report
              </a>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function attemptsNote(pre: TestResult | null, post: TestResult | null) {
  return (pre && pre.t > 1) || (post && post.t > 1) ? "Where a test was taken more than once, the first pre-test and the best post-test are used." : "";
}

function Stat({ label, value, sub, strong }: { label: string; value: string; sub: string; strong?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${strong ? "border-[#1c3a66] bg-[#1c3a66] text-white" : "bg-muted/40"}`}>
      <div className={`text-[11px] font-semibold uppercase tracking-wide ${strong ? "text-white/75" : "text-muted-foreground"}`}>{label}</div>
      <div className="font-serif text-2xl font-bold">{value}</div>
      <div className={`text-xs ${strong ? "text-white/75" : "text-muted-foreground"}`}>{sub}</div>
    </div>
  );
}

function Box({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-4">
      <h3 className="font-serif text-lg text-foreground">{title}</h3>
      {note && <p className="mb-2 text-xs text-muted-foreground">{note}</p>}
      {children}
    </section>
  );
}

function GRow({ label, a, b }: { label: string; a: string | number; b: string | number }) {
  return (
    <tr className="border-b border-border/60">
      <td className="py-1.5">{label}</td>
      <td className="py-1.5">{a}</td>
      <td className="py-1.5">{b}</td>
    </tr>
  );
}

function Mark({ ok }: { ok: boolean | null }) {
  if (ok === null) return <span className="text-muted-foreground">–</span>;
  return ok ? (
    <span className="font-bold text-emerald-600" aria-label="right">✓</span>
  ) : (
    <span className="font-bold text-red-600" aria-label="wrong">✗</span>
  );
}
