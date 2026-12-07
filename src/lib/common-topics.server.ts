/* Server-only: the files of each common topic, base64-encoded. Imported only by the
 * admin-checked server function, so they never ship to the browser bundle. */
import securityPptx from "@/content/common-topics/security-in-the-era-of-ai.pptx.b64.txt?raw";
import securityPdf from "@/content/common-topics/security-in-the-era-of-ai.pdf.b64.txt?raw";
import connectorsPptx from "@/content/common-topics/connect-claude-email-calendar.pptx.b64.txt?raw";
import connectorsPdf from "@/content/common-topics/connect-claude-email-calendar.pdf.b64.txt?raw";
import notebooklmPptx from "@/content/common-topics/notebooklm-official-sources.pptx.b64.txt?raw";
import notebooklmPdf from "@/content/common-topics/notebooklm-official-sources.pdf.b64.txt?raw";
import datavizPptx from "@/content/common-topics/data-analysis-visualization.pptx.b64.txt?raw";
import datavizPdf from "@/content/common-topics/data-analysis-visualization.pdf.b64.txt?raw";
import datavizData from "@/content/common-topics/data-analysis-visualization.data.b64.txt?raw";
import datavizAnswers from "@/content/common-topics/data-analysis-visualization.answers.b64.txt?raw";
import type { TopicFileKind } from "./common-topics";

export const TOPIC_FILES: Record<string, Partial<Record<TopicFileKind, { name: string; base64: string }>>> = {
  "security-in-the-era-of-ai": {
    pptx: { name: "Security-in-the-Era-of-AI.pptx", base64: securityPptx.trim() },
    pdf: { name: "Security-in-the-Era-of-AI.pdf", base64: securityPdf.trim() },
  },
  "connect-claude-email-calendar": {
    pptx: { name: "Connect-Claude-to-Email-and-Calendar.pptx", base64: connectorsPptx.trim() },
    pdf: { name: "Connect-Claude-to-Email-and-Calendar.pdf", base64: connectorsPdf.trim() },
  },
  "notebooklm-official-sources": {
    pptx: { name: "NotebookLM-for-Official-Sources.pptx", base64: notebooklmPptx.trim() },
    pdf: { name: "NotebookLM-for-Official-Sources.pdf", base64: notebooklmPdf.trim() },
  },
  "data-analysis-visualization": {
    pptx: { name: "Data-Analysis-and-Visualization-with-Claude.pptx", base64: datavizPptx.trim() },
    pdf: { name: "Data-Analysis-and-Visualization-with-Claude.pdf", base64: datavizPdf.trim() },
    data: { name: "ward_service_requests_messy.csv", base64: datavizData.trim() },
    answers: { name: "ward_service_requests_clean_reference.csv", base64: datavizAnswers.trim() },
  },
};
