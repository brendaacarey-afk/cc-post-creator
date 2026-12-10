import { useEffect, useState } from "react";
import { useParams } from "react-router";
import clsx from "clsx";
import { Check, MessageSquare, TriangleAlert } from "lucide-react";
import { AdPreview } from "@/components/previews/AdPreview";
import { FeedbackList } from "@/components/FeedbackList";
import { StatusPill } from "@/components/StatusPill";
import { Spinner } from "@/components/Layout";
import { LogoMark } from "@/components/Logo";
import { NotFound } from "./NotFound";
import { getFormat } from "@/lib/formats";
import { listFeedback, loadSharedPost, submitFeedback } from "@/lib/store";
import type { Feedback, FeedbackKind, Post } from "@/lib/types";

const NAME_KEY = "cc-reviewer-name";

export function Review() {
  const { id = "" } = useParams();
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [active, setActive] = useState(0);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? "");
  const [body, setBody] = useState("");
  const [onSlide, setOnSlide] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSharedPost(id)
      .then((p) => {
        setPost(p);
        if (p) document.title = `${p.title || p.clientName || "Ad mockup"} · Review`;
      })
      .catch(() => setPost(null));
    listFeedback(id).then(setFeedback).catch(() => {});
  }, [id]);

  async function send(kind: FeedbackKind) {
    if (!post) return;
    if (kind !== "approve" && !body.trim()) {
      setError(kind === "changes" ? "Say what you'd like changed." : "Write a comment first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      localStorage.setItem(NAME_KEY, name.trim());
      await submitFeedback({ postId: post.id, slideIndex: onSlide ? active : null, authorName: name, body, kind });
      setBody("");
      setFeedback(await listFeedback(post.id));
      if (kind === "approve") setPost({ ...post, status: "approved" });
      if (kind === "changes") setPost({ ...post, status: "changes_requested" });
      setDone(kind === "approve" ? "Approved. Thank you!" : kind === "changes" ? "Change request sent." : "Comment sent.");
      setTimeout(() => setDone(null), 4000);
    } catch {
      setError("Couldn't send that. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (post === undefined) return <Spinner label="Loading mockup" />;
  if (post === null) return <NotFound message="This review link doesn't work anymore. Ask your Carey Creative contact for a new one." />;

  const format = getFormat(post.format);
  const notes = post.showCampaignInfo && (post.objective || post.campaign || post.visualNotes);

  return (
    <div className="min-h-dvh">
      <header className="border-b border-ink-200 bg-oat-100">
        <div className="mx-auto flex max-w-[1120px] items-center gap-3 px-5 py-3">
          <LogoMark size={22} />
          <span className="text-sm font-bold">Carey Creative</span>
          <span className="text-sm text-ink-600">· Ad review</span>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1120px] items-start gap-10 px-5 pb-20 pt-10 lg:grid-cols-[400px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-8">
          <AdPreview draft={post} format={format} active={active} onActive={setActive} />
          {post.slides.length > 1 && (
            <div className="mt-3 flex justify-center gap-1.5">
              {post.slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Slide ${i + 1}`}
                  onClick={() => setActive(i)}
                  className={clsx(
                    "h-12 w-10 overflow-hidden rounded-md border-2",
                    i === active ? "border-indigo-500" : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  {s.kind === "video" ? <video src={s.url} className="h-full w-full object-cover" muted /> : <img src={s.url} alt="" className="h-full w-full object-cover" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow">
              {format.name} · {format.ratioLabel}
            </span>
            <StatusPill status={post.status} />
          </div>
          <h1 className="mt-2 text-[clamp(28px,3.4vw,44px)] font-black leading-[1.05] tracking-[-0.02em]">
            {post.title || post.clientName || "Ad mockup"}
          </h1>
          {post.clientName && post.title && <p className="mt-1 text-ink-600">For {post.clientName}</p>}

          {notes && (
            <div className="card mt-6 grid gap-3 p-5 text-sm sm:grid-cols-2">
              {post.objective && (
                <div>
                  <div className="label">Objective</div>
                  {post.objective}
                </div>
              )}
              {post.campaign && (
                <div>
                  <div className="label">Campaign</div>
                  {post.campaign}
                </div>
              )}
              {post.visualNotes && (
                <div className="sm:col-span-2">
                  <div className="label">Visual notes</div>
                  <p className="whitespace-pre-line">{post.visualNotes}</p>
                </div>
              )}
            </div>
          )}

          <section className="card mt-6 p-5 sm:p-6">
            <h2 className="text-lg font-bold">Any feedback?</h2>
            <p className="mt-1 text-sm text-ink-600">Leave a note, ask for changes, or approve it to run.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-[200px_1fr]">
              <div>
                <label className="label" htmlFor="rname">
                  Your name
                </label>
                <input id="rname" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
              </div>
              <div>
                <label className="label" htmlFor="rbody">
                  Comment
                </label>
                <textarea id="rbody" className="field min-h-24" value={body} onChange={(e) => setBody(e.target.value)} placeholder="What works, what should change…" />
              </div>
            </div>
            {post.slides.length > 1 && (
              <label className="mt-3 flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-[var(--color-indigo-500)]" checked={onSlide} onChange={(e) => setOnSlide(e.target.checked)} />
                About slide {active + 1} only
              </label>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => send("approve")}>
                <Check size={14} /> Approve
              </button>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => send("changes")}>
                <TriangleAlert size={14} /> Request changes
              </button>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => send("comment")}>
                <MessageSquare size={14} /> Comment
              </button>
            </div>
            <div aria-live="polite" className="mt-3 text-sm">
              {error && <span className="font-semibold text-[#9a3c12]">{error}</span>}
              {done && <span className="font-semibold text-[#1d6b3a]">{done}</span>}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="eyebrow mb-3">Conversation</h2>
            <FeedbackList items={feedback} onJump={setActive} />
          </section>
        </div>
      </div>
    </div>
  );
}
