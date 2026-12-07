/**
 * Common Topics: neutral, reusable sessions (decks) that any training package can include.
 * They live only behind the admin sign-in. A topic is listed here; its files are served by
 * `getCommonTopicFile` (common-topics.functions.ts) to admins only.
 *
 * Later, a training package will pull in the common topics listed in `packages` plus its own
 * specific material. For now no topic is linked to a package and none is public.
 */
export type TopicFileKind = "pptx" | "pdf";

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
];

export const TOPIC_FILE_LABEL: Record<TopicFileKind, string> = { pptx: "PowerPoint (.pptx)", pdf: "PDF" };
export const TOPIC_FILE_MIME: Record<TopicFileKind, string> = {
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  pdf: "application/pdf",
};
