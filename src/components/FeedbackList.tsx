import clsx from "clsx";
import { Check, MessageSquare, RotateCcw, ThumbsUp, TriangleAlert } from "lucide-react";
import type { Feedback } from "@/lib/types";

function when(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function FeedbackList({
  items,
  onResolve,
  onJump,
}: {
  items: Feedback[];
  onResolve?: (f: Feedback) => void;
  onJump?: (slideIndex: number) => void;
}) {
  if (items.length === 0) return <p className="text-sm text-ink-600">No feedback yet.</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((f) => {
        const Icon = f.kind === "approve" ? ThumbsUp : f.kind === "changes" ? TriangleAlert : MessageSquare;
        return (
          <li
            key={f.id}
            className={clsx("rounded-[10px] border bg-paper p-3 text-sm", f.resolved ? "border-ink-200 opacity-60" : "border-ink-200")}
          >
            <div className="flex items-center gap-2">
              <Icon
                size={14}
                className={f.kind === "approve" ? "text-[#1d6b3a]" : f.kind === "changes" ? "text-[#9a3c12]" : "text-indigo-700"}
              />
              <span className="font-bold">{f.authorName}</span>
              {f.kind === "approve" && <span className="text-[#1d6b3a]">approved</span>}
              {f.kind === "changes" && <span className="text-[#9a3c12]">asked for changes</span>}
              {f.slideIndex !== null && (
                <button
                  type="button"
                  onClick={() => onJump?.(f.slideIndex!)}
                  className="rounded-full bg-oat-100 px-2 text-[11px] font-bold text-ink-600 hover:text-ink-950"
                >
                  Slide {f.slideIndex + 1}
                </button>
              )}
              <span className="ml-auto text-xs text-ink-600">{when(f.createdAt)}</span>
            </div>
            {f.body && <p className="mt-1.5 whitespace-pre-line">{f.body}</p>}
            {onResolve && f.kind !== "approve" && (
              <button type="button" onClick={() => onResolve(f)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-ink-600 hover:text-ink-950">
                {f.resolved ? (
                  <>
                    <RotateCcw size={12} /> Reopen
                  </>
                ) : (
                  <>
                    <Check size={12} /> Mark done
                  </>
                )}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
