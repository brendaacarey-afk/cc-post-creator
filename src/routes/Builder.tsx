import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useBlocker, useNavigate, useParams, Link } from "react-router";
import clsx from "clsx";
import { Copy, Download, ExternalLink, FileArchive, Link2, Save } from "lucide-react";
import { AdPreview } from "@/components/previews/AdPreview";
import { SlideManager } from "@/components/SlideManager";
import { CopyGenerator } from "@/components/CopyGenerator";
import { FeedbackList } from "@/components/FeedbackList";
import { StatusPill } from "@/components/StatusPill";
import { SignInGate, Spinner } from "@/components/Layout";
import { NotFound } from "./NotFound";
import { CTAS, FORMATS, getFormat, isFormatId, type FormatId } from "@/lib/formats";
import { emptyDraft, type Feedback, type PostDraft, type PostStatus } from "@/lib/types";
import { listFeedback, loadPost, resolveFeedback, savePost, setStatus } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { downloadUrl, downloadZip, nodeToPng, slugify } from "@/lib/exporter";

function Section({ n, title, children, aside }: { n: string; title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="font-mono text-xs font-semibold text-ink-600">{n}</span>
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="ml-auto">{aside}</div>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  count,
  max,
  children,
}: {
  label: string;
  hint?: string;
  count?: number;
  max?: number;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="label">{label}</span>
        {count !== undefined && max !== undefined && (
          <span className={clsx("text-xs tabular-nums", count > max ? "font-bold text-[#9a3c12]" : "text-ink-600")}>
            {count}/{max}
          </span>
        )}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-xs text-ink-600">{hint}</p>}
    </div>
  );
}

export function Builder() {
  const { format: formatParam, id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [draft, setDraft] = useState<PostDraft | null>(() =>
    id ? null : emptyDraft(isFormatId(formatParam) ? formatParam : "ig_carousel"),
  );
  const [status, setPostStatus] = useState<PostStatus>("draft");
  const [missing, setMissing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [active, setActive] = useState(0);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const previewRef = useRef<HTMLDivElement>(null);

  // Load an existing post.
  useEffect(() => {
    if (!id || !user) return;
    let live = true;
    loadPost(id)
      .then((p) => {
        if (!live) return;
        if (!p) return setMissing(true);
        const { id: _i, status: s, createdAt: _c, updatedAt: _u, ...d } = p;
        setDraft(d);
        setPostStatus(s);
        setDirty(false);
      })
      .catch(() => live && setMissing(true));
    listFeedback(id).then((f) => live && setFeedback(f)).catch(() => {});
    return () => {
      live = false;
    };
  }, [id, user]);

  const format = useMemo(() => getFormat(draft?.format), [draft?.format]);

  const update = useCallback(<K extends keyof PostDraft>(key: K, value: PostDraft[K]) => {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
    setDirty(true);
  }, []);

  // Warn before leaving with unsaved work.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirtyRef.current && currentLocation.pathname !== nextLocation.pathname,
  );

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function save(): Promise<string | null> {
    if (!draft) return null;
    setSaving(true);
    setError(null);
    try {
      const newId = await savePost(draft, id);
      dirtyRef.current = false;
      setDirty(false);
      if (!id) navigate(`/edit/${newId}`, { replace: true });
      flash("Saved");
      return newId;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    const postId = dirty || !id ? await save() : id;
    if (!postId) return;
    const url = `${window.location.origin}/p/${postId}`;
    try {
      await navigator.clipboard.writeText(url);
      flash("Review link copied");
    } catch {
      window.prompt("Copy the review link", url);
    }
    if (status === "draft") {
      await setStatus(postId, "in_review").catch(() => {});
      setPostStatus("in_review");
    }
  }

  async function exportCurrent() {
    if (!previewRef.current) return;
    setExporting(true);
    try {
      const png = await nodeToPng(previewRef.current);
      downloadUrl(png, `${slugify(draft?.title || draft?.handle || format.name)}-${active + 1}.png`);
    } catch {
      setError("Export failed. Video slides can't be captured as PNG.");
    } finally {
      setExporting(false);
    }
  }

  async function exportAll() {
    if (!previewRef.current || !draft) return;
    setExporting(true);
    const start = active;
    try {
      const files: { name: string; dataUrl: string }[] = [];
      for (let i = 0; i < Math.max(draft.slides.length, 1); i++) {
        setActive(i);
        await new Promise((r) => setTimeout(r, 450));
        files.push({ name: `${String(i + 1).padStart(2, "0")}.png`, dataUrl: await nodeToPng(previewRef.current) });
      }
      await downloadZip(files, `${slugify(draft.title || draft.handle || format.name)}.zip`);
    } catch {
      setError("Export failed. Video slides can't be captured as PNG.");
    } finally {
      setActive(start);
      setExporting(false);
    }
  }

  if (user === undefined) return <Spinner />;
  if (user === null) return <SignInGate action={id ? "edit this post" : "build a mockup"} />;
  if (missing) return <NotFound message="This post doesn't exist, or it belongs to another account." />;
  if (!draft) return <Spinner label="Loading post" />;

  const openFeedback = feedback.filter((f) => f.kind !== "approve" && !f.resolved).length;

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-28 pt-8 sm:px-8">
      {/* Title row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="eyebrow flex flex-wrap items-center gap-2">
            {id ? "Editing" : "New"} · {format.ratioLabel}
            {id && <StatusPill status={status} />}
          </div>
          <input
            aria-label="Post name"
            className="mt-1 w-full bg-transparent text-[clamp(24px,3vw,36px)] font-black tracking-[-0.02em] outline-none placeholder:text-ink-400"
            placeholder="Untitled mockup"
            value={draft.title}
            onChange={(e) => update("title", e.target.value)}
          />
        </div>
        <label className="flex w-full items-center gap-2 text-sm sm:w-auto">
          <span className="label mb-0 hidden sm:block">Placement</span>
          <select
            className="field py-2 sm:w-auto"
            value={draft.format}
            onChange={(e) => {
              const f = getFormat(e.target.value);
              setDraft((d) => (d ? { ...d, format: e.target.value as FormatId, slides: d.slides.slice(0, f.maxSlides) } : d));
              setActive(0);
              setDirty(true);
            }}
          >
            {FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.ratioLabel})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* Editor */}
        <div className="space-y-5">
          <Section n="01" title={format.maxSlides > 1 ? "Slides" : "Creative"}>
            <SlideManager format={format} slides={draft.slides} active={active} onActive={setActive} onChange={(s) => update("slides", s)} />
          </Section>

          <Section
            n="02"
            title="Copy"
            aside={
              <CopyGenerator
                format={format}
                clientName={draft.clientName}
                onApply={(v) => {
                  setDraft((d) =>
                    d
                      ? {
                          ...d,
                          caption: v.primary,
                          headline: format.fields.headline ? v.headline : d.headline,
                          description: format.fields.description ? v.description : d.description,
                          cta: (CTAS as readonly string[]).includes(v.cta) ? v.cta : d.cta,
                        }
                      : d,
                  );
                  setDirty(true);
                }}
              />
            }
          >
            <div className="space-y-4">
              <Field label={format.primaryLabel} hint={format.primaryHint} count={draft.caption.length} max={format.platform === "facebook" ? 500 : 2200}>
                <textarea
                  className="field min-h-32"
                  placeholder={`Write the ${format.primaryLabel.toLowerCase()} the client will see…`}
                  value={draft.caption}
                  onChange={(e) => update("caption", e.target.value)}
                />
              </Field>
              {(format.fields.headline || format.fields.description) && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {format.fields.headline && (
                    <Field label="Headline" hint="Short and benefit-led." count={draft.headline.length} max={40}>
                      <input className="field" value={draft.headline} onChange={(e) => update("headline", e.target.value)} />
                    </Field>
                  )}
                  {format.fields.description && (
                    <Field label="Link description" hint="Shows above the headline, often your URL." count={draft.description.length} max={30}>
                      <input
                        className="field"
                        placeholder="yourbrand.com"
                        value={draft.description}
                        onChange={(e) => update("description", e.target.value)}
                      />
                    </Field>
                  )}
                </div>
              )}
              <Field label="Call to action button">
                <select className="field" value={draft.cta} onChange={(e) => update("cta", e.target.value)}>
                  {CTAS.map((c) => (
                    <option key={c} value={c}>
                      {c || "No button"}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Section>

          <Section n="03" title="Account">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Client">
                <input
                  className="field"
                  placeholder="Client or brand name"
                  value={draft.clientName}
                  onChange={(e) => update("clientName", e.target.value)}
                />
              </Field>
              <Field label="Handle">
                <input className="field" placeholder="@yourbrand" value={draft.handle} onChange={(e) => update("handle", e.target.value)} />
              </Field>
              {format.fields.location && (
                <Field label="Location (optional)">
                  <input
                    className="field"
                    placeholder="Wilmington, DE"
                    value={draft.location}
                    onChange={(e) => update("location", e.target.value)}
                  />
                </Field>
              )}
              <Field label="Profile picture">
                <div className="flex items-center gap-3">
                  {draft.avatarUrl ? (
                    <img src={draft.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-oat-100" />
                  )}
                  <label className="btn btn-ghost btn-sm cursor-pointer">
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) update("avatarUrl", URL.createObjectURL(f));
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {draft.avatarUrl && (
                    <button type="button" className="text-sm font-semibold text-ink-600 hover:text-ink-950" onClick={() => update("avatarUrl", null)}>
                      Remove
                    </button>
                  )}
                </div>
              </Field>
            </div>
          </Section>

          <Section n="04" title="Campaign notes">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Objective">
                <input className="field" placeholder="Sales, leads, traffic…" value={draft.objective} onChange={(e) => update("objective", e.target.value)} />
              </Field>
              <Field label="Campaign">
                <input
                  className="field"
                  placeholder="Spring launch, prospecting"
                  value={draft.campaign}
                  onChange={(e) => update("campaign", e.target.value)}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Visual notes">
                  <textarea
                    className="field min-h-20"
                    placeholder="Art direction, references, palette, dos and don'ts…"
                    value={draft.visualNotes}
                    onChange={(e) => update("visualNotes", e.target.value)}
                  />
                </Field>
              </div>
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[var(--color-indigo-500)]"
                checked={draft.showCampaignInfo}
                onChange={(e) => update("showCampaignInfo", e.target.checked)}
              />
              <span className="text-sm">
                <b>Show these notes to the client</b>
                <span className="block text-ink-600">When off, only you see them.</span>
              </span>
            </label>
          </Section>

          {id && (
            <Section n="05" title="Client feedback" aside={openFeedback ? <span className="pill bg-orange-100 text-ink-950">{openFeedback} open</span> : null}>
              <FeedbackList
                items={feedback}
                onJump={setActive}
                onResolve={async (f) => {
                  await resolveFeedback(id, f.id, !f.resolved);
                  setFeedback((list) => list.map((x) => (x.id === f.id ? { ...x, resolved: !f.resolved } : x)));
                }}
              />
            </Section>
          )}
        </div>

        {/* Preview */}
        <aside className="lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <span className="eyebrow">Preview</span>
            {draft.slides.length > 1 && (
              <span className="text-xs font-semibold text-ink-600">
                Slide {active + 1} of {draft.slides.length}
              </span>
            )}
          </div>
          <div className="mt-3 flex justify-center">
            <AdPreview ref={previewRef} draft={draft} format={format} active={active} onActive={setActive} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={exportCurrent} disabled={exporting}>
              <Download size={14} /> PNG
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={exportAll} disabled={exporting || draft.slides.length < 2}>
              <FileArchive size={14} /> All slides .zip
            </button>
          </div>
          {id && (
            <Link to={`/p/${id}`} target="_blank" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-indigo-700 hover:underline">
              Open client view <ExternalLink size={13} />
            </Link>
          )}
        </aside>
      </div>

      {/* Action bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink-200 bg-cream-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] items-center gap-3 px-4 py-3 sm:px-8">
          <span className="text-sm text-ink-600" aria-live="polite">
            {error ? <span className="font-semibold text-[#9a3c12]">{error}</span> : toast ? <b className="text-ink-950">{toast}</b> : dirty ? "Unsaved changes" : id ? "All changes saved" : ""}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {id && (
              <button
                type="button"
                className="btn btn-ghost hidden sm:inline-flex"
                onClick={async () => {
                  await navigator.clipboard.writeText(`${window.location.origin}/p/${id}`).catch(() => {});
                  flash("Link copied");
                }}
              >
                <Copy size={14} /> Copy link
              </button>
            )}
            <button type="button" className="btn btn-dark" onClick={save} disabled={saving || (!dirty && !!id)}>
              <Save size={14} /> {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" className="btn btn-primary" onClick={share} disabled={saving}>
              <Link2 size={14} /> Send for review →
            </button>
          </div>
        </div>
      </div>

      {blocker.state === "blocked" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 p-4">
          <div className="card w-full max-w-sm p-6">
            <h2 className="text-lg font-bold">Leave without saving?</h2>
            <p className="mt-2 text-sm text-ink-600">Your changes to this mockup will be lost.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => blocker.reset()}>
                Stay
              </button>
              <button type="button" className="btn btn-dark btn-sm" onClick={() => blocker.proceed()}>
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
