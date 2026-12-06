import { forwardRef } from "react";
import type { FormatDef } from "@/lib/formats";
import type { PostDraft } from "@/lib/types";
import { FacebookFeed } from "./FacebookFeed";
import { InstagramFeed } from "./InstagramFeed";
import { InstagramVertical } from "./InstagramVertical";

interface Props {
  draft: PostDraft;
  format: FormatDef;
  active: number;
  onActive: (i: number) => void;
  width?: number;
}

/** Phone-width card that renders the right platform chrome for a format. */
export const AdPreview = forwardRef<HTMLDivElement, Props>(function AdPreview({ draft, format, active, onActive, width }, ref) {
  const Chrome = format.chrome === "fb-feed" ? FacebookFeed : format.chrome === "ig-vertical" ? InstagramVertical : InstagramFeed;
  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-[18px] border border-ink-200 bg-white shadow-[var(--shadow-card-lg)]"
      style={{ width: width ?? (format.chrome === "ig-vertical" ? 300 : 360), maxWidth: "100%" }}
    >
      <Chrome draft={draft} format={format} active={Math.min(active, Math.max(draft.slides.length - 1, 0))} onActive={onActive} />
    </div>
  );
});
