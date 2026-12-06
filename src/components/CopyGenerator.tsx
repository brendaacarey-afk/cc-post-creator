import { useState } from "react";
import clsx from "clsx";
import { Sparkles } from "lucide-react";
import type { FormatDef } from "@/lib/formats";
import { generateCopy, type CopyVariant } from "@/lib/store";
import { isLocalMode } from "@/lib/supabase";

export function CopyGenerator({
  format,
  clientName,
  onApply,
}: {
  format: FormatDef;
  clientName: string;
  onApply: (v: CopyVariant) => void;
}) {
  const [open, setOpen] = useState(false);
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [variants, setVariants] = useState<CopyVariant[]>([]);
  const [picked, setPicked] = useState<number | null>(null);

  async function run() {
    if (!brief.trim() || busy) return;
    setBusy(true);
    setError(null);
    setPicked(null);
    try {
      setVariants(await generateCopy({ brief: brief.trim(), format: format.id, clientName }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't generate copy. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost btn-sm">
        <Sparkles size={14} /> Write it with AI
      </button>
    );
  }

  return (
    <div className="rounded-[14px] border border-indigo-100 bg-indigo-100/40 p-4">
      <label className="label" htmlFor="brief">
        AI copy brief
      </label>
      <textarea
        id="brief"
        className="field min-h-24"
        placeholder="The offer, product, audience, tone, and anything that must be mentioned…"
        value={brief}
        onChange={(e) => setBrief(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run();
        }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-secondary btn-sm" disabled={!brief.trim() || busy || isLocalMode} onClick={run}>
          <Sparkles size={14} /> {busy ? "Writing…" : variants.length ? "Try again" : "Write 3 options"}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          Close
        </button>
        {isLocalMode && <span className="text-xs text-ink-600">Needs the Supabase backend.</span>}
      </div>
      {error && <p className="mt-2 text-sm font-semibold text-[#9a3c12]">{error}</p>}

      {variants.length > 0 && (
        <ul className="mt-4 space-y-2">
          {variants.map((v, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => {
                  setPicked(i);
                  onApply(v);
                }}
                className={clsx(
                  "w-full rounded-[10px] border bg-paper p-3 text-left text-sm transition-colors",
                  picked === i ? "border-indigo-500" : "border-ink-200 hover:border-ink-400",
                )}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-indigo-700">{v.angle}</span>
                  <span className="text-xs font-semibold text-ink-600">{picked === i ? "Applied" : "Use this →"}</span>
                </div>
                <p className="whitespace-pre-line">{v.primary}</p>
                {format.fields.headline && v.headline && (
                  <p className="mt-1.5">
                    <b>Headline:</b> {v.headline}
                  </p>
                )}
                {format.fields.description && v.description && (
                  <p>
                    <b>Description:</b> {v.description}
                  </p>
                )}
                {v.cta && (
                  <p>
                    <b>CTA:</b> {v.cta}
                  </p>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
