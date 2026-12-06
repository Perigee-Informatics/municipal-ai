import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, Eye, Lock, Loader2, MonitorPlay, PlayCircle, X } from "lucide-react";
import { AdminPage, Panel, Pill } from "@/components/admin/AdminPage";
import { Button } from "@/components/ui/button";
import { COMMON_TOPICS, TOPIC_FILE_LABEL, type CommonTopic, type TopicFileKind } from "@/lib/common-topics";
import { getCommonTopicFile } from "@/lib/common-topics.functions";

export const Route = createFileRoute("/_authenticated/admin/topics")({
  head: () => ({ meta: [{ title: "Common topics — Admin" }, { name: "robots", content: "noindex" }] }),
  component: CommonTopics,
});

function toBlob(base64: string, mime: string) {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function fetchFile(slug: string, kind: TopicFileKind) {
  const f = await getCommonTopicFile({ data: { slug, kind } });
  return { name: f.name, blob: toBlob(f.base64, f.mime) };
}

function CommonTopics() {
  const [preview, setPreview] = useState<{ title: string; url: string } | null>(null);
  const [presenting, setPresenting] = useState<{ title: string; url: string } | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  return (
    <AdminPage
      title="Common topics"
      description="Neutral sessions that any training package can reuse. Only you (signed in as administrator) can see them; none is public. Later, each training package will pull in the common topics it needs plus its own specific material."
      wide
    >
      <div className="grid gap-4 md:grid-cols-2">
        {COMMON_TOPICS.map((t) => (
          <TopicCard
            key={t.slug}
            topic={t}
            onPreview={(url) => setPreview((old) => { if (old) URL.revokeObjectURL(old.url); return { title: t.title, url }; })}
            onPresent={(url) => setPresenting({ title: t.title, url })}
          />
        ))}
      </div>
      {preview && (
        <Panel
          title={preview.title}
          actions={
            <Button size="sm" variant="ghost" onClick={() => setPreview(null)} aria-label="Close">
              <X />
            </Button>
          }
          bodyClassName="p-0"
        >
          <iframe src={preview.url} title={preview.title} className="h-[80vh] w-full rounded-b-xl bg-white" />
        </Panel>
      )}
      {presenting && (
        <Presenter
          title={presenting.title}
          url={presenting.url}
          onClose={() => {
            URL.revokeObjectURL(presenting.url);
            setPresenting(null);
          }}
        />
      )}
    </AdminPage>
  );
}

/** Full-screen slide show of a topic's PDF: one slide per screen; arrow keys, Page Up/Down or
 * the mouse wheel move between slides; links in the slides (e.g. the cover reel) stay clickable. */
function Presenter({ title, url, onClose }: { title: string; url: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = box.current;
    // Full screen where the browser allows it; otherwise the overlay still fills the window.
    el?.requestFullscreen?.().catch(() => {});
    const onChange = () => {
      if (!document.fullscreenElement) close.current();
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);
  return (
    <div ref={box} className="fixed inset-0 z-[100] flex flex-col bg-black">
      <div className="flex items-center justify-between gap-3 px-4 py-1.5 text-xs text-white/70">
        <span className="truncate">{title} · use ← → or Page Up/Down · Esc to exit</span>
        <button type="button" onClick={onClose} className="rounded px-2 py-1 hover:bg-white/10" aria-label="Exit presentation">
          <X className="h-4 w-4" />
        </button>
      </div>
      <iframe
        ref={frame}
        src={`${url}#page=1&view=Fit&toolbar=0&navpanes=0&pagemode=none`}
        title={title}
        className="w-full flex-1 border-0 bg-black"
        onLoad={() => frame.current?.focus()}
      />
    </div>
  );
}

function TopicCard({ topic, onPreview, onPresent }: { topic: CommonTopic; onPreview: (url: string) => void; onPresent: (url: string) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the file");
    } finally {
      setBusy(null);
    }
  }

  const download = (kind: TopicFileKind) =>
    run(kind, async () => {
      const { name, blob } = await fetchFile(topic.slug, kind);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    });

  const present = () =>
    run("present", async () => {
      const { blob } = await fetchFile(topic.slug, "pdf");
      onPresent(URL.createObjectURL(blob));
    });

  const showPdf = () =>
    run("preview", async () => {
      const { blob } = await fetchFile(topic.slug, "pdf");
      onPreview(URL.createObjectURL(blob));
    });

  return (
    <Panel
      title={
        <span className="flex flex-wrap items-center gap-2">
          {topic.title}
          <Pill>
            <Lock className="mr-1 inline h-3 w-3" />
            Private
          </Pill>
        </span>
      }
      description={`${topic.slides} slides · ${topic.audience} · updated ${topic.updated}`}
    >
      <p className="text-sm text-muted-foreground">{topic.summary}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {topic.tags.map((tag) => (
          <span key={tag} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {topic.files.includes("pdf") && (
          <Button size="sm" onClick={present} disabled={!!busy}>
            {busy === "present" ? <Loader2 className="animate-spin" /> : <MonitorPlay />}
            Present
          </Button>
        )}
        {topic.files.includes("pdf") && (
          <Button size="sm" variant="secondary" onClick={showPdf} disabled={!!busy}>
            {busy === "preview" ? <Loader2 className="animate-spin" /> : <Eye />}
            View slides here
          </Button>
        )}
        {topic.files.map((kind) => (
          <Button key={kind} size="sm" variant="outline" onClick={() => download(kind)} disabled={!!busy}>
            {busy === kind ? <Loader2 className="animate-spin" /> : <Download />}
            {TOPIC_FILE_LABEL[kind]}
          </Button>
        ))}
        {topic.onlineUrl && (
          <Button asChild size="sm" variant="ghost">
            <a href={topic.onlineUrl} target="_blank" rel="noopener">
              <ExternalLink />
              Online version
            </a>
          </Button>
        )}
        {topic.introLink && (
          <Button asChild size="sm" variant="ghost">
            <a href={topic.introLink.url} target="_blank" rel="noopener">
              <PlayCircle />
              {topic.introLink.label}
            </a>
          </Button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium">Outline ({topic.outline.length} slides)</summary>
        <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-muted-foreground">
          {topic.outline.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ol>
      </details>
      <p className="mt-3 text-xs text-muted-foreground">
        Used in training packages: {topic.packages.length ? topic.packages.join(", ") : "none yet"}
      </p>
    </Panel>
  );
}
