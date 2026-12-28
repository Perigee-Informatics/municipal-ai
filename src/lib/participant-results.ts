import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

/*
 * Individual results: one row per participant and event in participant_reports (RLS: the
 * participant and trainers can read it). The row holds the person's own answers and scores;
 * the question texts and the group statistics (no names) are in a shared summary file next to
 * the PDFs, e.g. /workshop/results/aicso001-summary.json.
 */

export type TestResult = {
  s: number; // score out of 10
  m: number; // minutes taken
  t: number; // attempts (the first is scored)
  p: number; // % of the group that scored lower
  a: number[]; // answer index per question, in question-id order
};

export type ReportData = {
  v: 1;
  name: string;
  cert: string;
  office: string | null;
  pre: TestResult | null;
  post: TestResult | null;
  k: number[]; // correct answer index per question, in question-id order
};

export type ReportRow = {
  profile_id: string;
  event_id: string;
  data: ReportData;
  certificate_url: string | null;
  report_url: string | null;
  created_at: string;
};

type GroupTest = {
  n: number;
  avg: number;
  median: number;
  min: number;
  max: number;
  dist: number[];
  per_q: Record<string, number>;
  per_topic: Record<string, number>;
};

export type ResultsSummary = {
  event_code: string;
  event: string;
  date: string;
  place: string;
  topics: string[];
  questions: { id: number; q: string; o: string[]; topic: string }[];
  group: { pre: GroupTest; post: GroupTest; paired_n: number; paired_gain: number };
};

// participant_reports is not in the generated database types yet
const db = supabase as unknown as SupabaseClient;

export async function fetchReports(profileId?: string): Promise<ReportRow[]> {
  let q = db.from("participant_reports").select("*").order("created_at", { ascending: false });
  if (profileId) q = q.eq("profile_id", profileId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as ReportRow[];
}

export async function fetchSummary(eventCode: string): Promise<ResultsSummary> {
  const res = await fetch(`/workshop/results/${eventCode.toLowerCase()}-summary.json`);
  if (!res.ok) throw new Error("summary-missing");
  return (await res.json()) as ResultsSummary;
}

export async function fetchEventCode(eventId: string): Promise<string> {
  const { data, error } = await supabase.from("events").select("code").eq("id", eventId).maybeSingle();
  if (error || !data) throw error ?? new Error("event-missing");
  return data.code;
}

export type Derived = {
  topicPct: (t: TestResult | null, topic: string) => number | null;
  correct: (t: TestResult | null, i: number) => boolean | null;
  gain: number | null;
  normGain: number | null;
  latest: TestResult | null;
  latestKind: "pre" | "post" | null;
  strengths: string[];
  review: { n: number; q: string; topic: string; right: string }[];
};

export function derive(d: ReportData, s: ResultsSummary): Derived {
  const correct = (t: TestResult | null, i: number) => (t ? t.a[i] === d.k[i] : null);
  const topicPct = (t: TestResult | null, topic: string) => {
    if (!t) return null;
    const idx = s.questions.map((q, i) => (q.topic === topic ? i : -1)).filter((i) => i >= 0);
    return Math.round((100 * idx.filter((i) => t.a[i] === d.k[i]).length) / idx.length);
  };
  const gain = d.pre && d.post ? d.post.s - d.pre.s : null;
  const normGain = d.pre && d.post && d.pre.s < 10 ? Math.round((100 * (d.post.s - d.pre.s)) / (10 - d.pre.s)) : null;
  const latest = d.post ?? d.pre;
  const latestKind = d.post ? "post" : d.pre ? "pre" : null;
  const strengths = latest ? s.topics.filter((t) => topicPct(latest, t) === 100) : [];
  const review = latest
    ? s.questions
        .map((q, i) => ({ n: i + 1, q: q.q, topic: q.topic, right: q.o[d.k[i] ?? 0] ?? "", ok: latest.a[i] === d.k[i] }))
        .filter((r) => !r.ok)
        .map(({ ok: _ok, ...r }) => r)
    : [];
  return { topicPct, correct, gain, normGain, latest, latestKind, strengths, review };
}
