/**
 * Common Topics: neutral, reusable sessions (decks) that any training package can include.
 * They live only behind the admin sign-in. A topic is listed here; its files are served by
 * `getCommonTopicFile` (common-topics.functions.ts) to admins only.
 *
 * Later, a training package will pull in the common topics listed in `packages` plus its own
 * specific material. For now no topic is linked to a package and none is public.
 */
/** "data" is a practice file for participants; "answers" is the facilitator's reference result. */
export type TopicFileKind = "pptx" | "pdf" | "data" | "answers";

export type CommonTopic = {
  slug: string;
  title: string;
  summary: string;
  audience: string;
  slides: number;
  updated: string; // YYYY-MM-DD
  tags: string[];
  /** The editable online version of the deck (Claude artifact, private to the owner). */
  onlineUrl?: string;
  /** A link the deck opens with (e.g. a reel on the cover). */
  introLink?: { label: string; url: string };
  files: TopicFileKind[];
  outline: string[];
  /** Training package keys this topic is part of (to be filled when packages pull topics in). */
  packages: string[];
  /** Kept false: common topics are private until decided otherwise. */
  isPublic: false;
};

export const COMMON_TOPICS: CommonTopic[] = [
  {
    slug: "security-in-the-era-of-ai",
    title: "Security in the Era of AI",
    summary:
      "Real business losses from AI-enabled fraud and AI mistakes, how impersonation scams work, and healthy habits for AI apps, agents, phones and laptops. Every case is sourced on its slide.",
    audience: "Any audience; non-technical",
    slides: 16,
    updated: "2026-12-06",
    tags: ["Security", "Deepfakes", "Data privacy", "Healthy habits"],
    onlineUrl: "https://claude.ai/artifact/MQZMtMZRPGAhY3usaRUBVn",
    introLink: { label: "Cover reel", url: "https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Freel%2F1355069402280464" },
    files: ["pptx", "pdf"],
    outline: [
      "Cover and presenter profile",
      "AI makes old tricks far more convincing",
      "The cost of AI-related failures",
      "Anatomy of an AI impersonation scam",
      "Case 1: Arup deepfake video call (Hong Kong, 2024)",
      "Case 2: Cloned CEO voice (UK energy firm, 2019)",
      "Case 3: Cloned minister’s voice (Italy, 2025)",
      "Case 4: Ferrari, the scam that failed (2024)",
      "Case 5: Samsung code pasted into ChatGPT (2023)",
      "Case 6: Air Canada chatbot ruling (2024)",
      "Case 7: Deloitte Australia refund (2025)",
      "Three quick cautionary tales",
      "Healthy habits: chatbots and AI tools",
      "Healthy habits: accounts, agents and devices",
      "Secure the AI apps on your phone and laptop",
      "Take-home message and red flags",
    ],
    packages: [],
    isPublic: false,
  },
  {
    slug: "connect-claude-email-calendar",
    title: "Connect Claude to Your Email and Calendar",
    summary:
      "A 20-minute hands-on session: link Claude to Gmail and Google Calendar with connectors, then practise four everyday tasks (find and summarise, draft a reply without sending, review your week, book a meeting) and six habits for safe use. Screens are illustrative mockups with sample data.",
    audience: "Any audience; bring a laptop or phone and a Google account",
    slides: 11,
    updated: "2026-12-07",
    tags: ["Hands-on", "Connectors", "Gmail", "Google Calendar", "Productivity"],
    onlineUrl: "https://claude.ai/artifact/Hg7oTAnsb1Ng6bHDDJh4xc",
    files: ["pptx", "pdf"],
    outline: [
      "Cover and presenter profile",
      "Plan: 20 minutes, mostly hands-on",
      "What connectors are (and how they differ from plugins)",
      "What Claude can do in Gmail and Google Calendar",
      "Connect once: link Gmail and Google Calendar",
      "Workout 1: Find and summarise emails",
      "Workout 2: Draft a reply, don’t send it",
      "Workout 3: Review your week",
      "Workout 4: Find a time and book it",
      "Six habits for safe use",
      "Take-home prompts",
    ],
    packages: [],
    isPublic: false,
  },
  {
    slug: "notebooklm-official-sources",
    title: "NotebookLM for Official and Referenced Sources",
    summary:
      "A 22-minute hands-on session on NotebookLM (renamed Gemini Notebook in July 2026): load acts, guidelines and reports, then practise five workouts (get the exact clause with citations, compare two versions, test what is not covered, draft a cited briefing note, Studio learning tools), four checks for official work and safe-use habits. Screens are illustrative mockups with sample documents.",
    audience: "Officials, researchers and staff who work with official documents; bring a laptop, a Google account and 2–3 public PDFs",
    slides: 13,
    updated: "2026-12-07",
    tags: ["Hands-on", "NotebookLM", "Gemini Notebook", "Citations", "Official documents"],
    onlineUrl: "https://claude.ai/artifact/TRkoawqoLR9ZYnB9vFybii",
    files: ["pptx", "pdf"],
    outline: [
      "Cover and presenter profile",
      "Plan: 22 minutes, mostly hands-on",
      "Why NotebookLM: answers from your documents, with citations",
      "What to load, and the limits",
      "Build a notebook from official PDFs",
      "Workout 1: Ask, and get the clause",
      "Workout 2: Compare two versions",
      "Workout 3: Test what is not there",
      "Workout 4: Draft a cited briefing note",
      "Workout 5: Turn sources into learning tools (optional)",
      "Four checks for official work",
      "Protect what you upload",
      "Take-home prompts",
    ],
    packages: [],
    isPublic: false,
  },
  {
    slug: "data-analysis-visualization",
    title: "Data Analysis and Visualization with Claude",
    summary:
      "A 30-minute hands-on session: participants take a deliberately messy file of 1,000 ward service requests, profile and clean it with Claude (keeping a log), chart it, draw findings with numbers, and build an interactive dashboard with filters. Includes the practice CSV and a facilitator answer key. Data is fictional; screens are illustrative mockups.",
    audience: "Any audience that works with spreadsheets; bring a laptop and a Claude account",
    slides: 14,
    updated: "2026-12-07",
    tags: ["Hands-on", "Data cleaning", "Charts", "Dashboards", "Practice data"],
    onlineUrl: "https://claude.ai/artifact/HsFno3Q6QB5aXzXS12sgXA",
    files: ["pptx", "pdf", "data", "answers"],
    outline: [
      "Cover and presenter profile",
      "Plan: 30 minutes, almost all hands-on",
      "The practice file: 1,000 messy ward service requests",
      "Set up: turn on file analysis, then upload",
      "Workout 1: Profile before you fix",
      "Workout 2: Clean it, and keep a log",
      "Watch out: day-first or month-first dates",
      "Workout 3: Ask for the charts you need",
      "Workout 4: Turn charts into findings",
      "Workout 5: Make it interactive (dashboard)",
      "Workout 6: Refine it, then share it",
      "Four checks for any analysis",
      "Handle real data with care",
      "Take-home prompts",
    ],
    packages: [],
    isPublic: false,
  },
];

export const TOPIC_FILE_LABEL: Record<TopicFileKind, string> = {
  pptx: "PowerPoint (.pptx)",
  pdf: "PDF",
  data: "Practice data (.csv)",
  answers: "Answer key (.csv)",
};
export const TOPIC_FILE_MIME: Record<TopicFileKind, string> = {
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  pdf: "application/pdf",
  data: "text/csv",
  answers: "text/csv",
};
