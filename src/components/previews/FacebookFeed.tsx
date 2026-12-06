import { useState } from "react";
import type { FormatDef } from "@/lib/formats";
import type { PostDraft } from "@/lib/types";
import { Avatar, Comment, displayHandle, Media, More, Share, SlideNav, ThumbUp, truncate } from "./shared";

export function FacebookFeed({
  draft,
  format,
  active,
  onActive,
}: {
  draft: PostDraft;
  format: FormatDef;
  active: number;
  onActive: (i: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const name = draft.clientName.trim() || displayHandle(draft.handle);
  const text = truncate(draft.caption, 125);
  const slide = draft.slides[active];

  return (
    <div className="platform bg-white text-[14px] leading-[19px] text-[#050505]">
      <div className="flex items-start gap-2 px-3 pb-2 pt-3">
        <Avatar url={draft.avatarUrl} name={name} size={40} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold">{name}</div>
          <div className="flex items-center gap-1 text-[12px] text-[#65676b]">
            Sponsored ·
            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm5.9 7h-2.4a12 12 0 0 0-1-4.6A6 6 0 0 1 13.9 7zM8 2c.6.8 1.3 2.4 1.5 5h-3C6.7 4.4 7.4 2.8 8 2zM5.5 2.4a12 12 0 0 0-1 4.6H2.1a6 6 0 0 1 3.4-4.6zM2.1 9h2.4a12 12 0 0 0 1 4.6A6 6 0 0 1 2.1 9zM8 14c-.6-.8-1.3-2.4-1.5-5h3c-.2 2.6-.9 4.2-1.5 5zm2.5-.4a12 12 0 0 0 1-4.6h2.4a6 6 0 0 1-3.4 4.6z" /></svg>
          </div>
        </div>
        <More size={20} />
      </div>

      <div className="whitespace-pre-line break-words px-3 pb-3">
        {draft.caption ? (
          <>
            {expanded ? draft.caption : text.head}
            {text.cut && !expanded && (
              <>
                {"… "}
                <button type="button" className="font-semibold text-[#65676b]" onClick={() => setExpanded(true)}>
                  See more
                </button>
              </>
            )}
          </>
        ) : (
          <span className="text-[#8a8d91]">Your primary text appears here.</span>
        )}
      </div>

      <div className="relative w-full overflow-hidden bg-[#f0f2f5]" style={{ aspectRatio: String(format.ratio) }}>
        <Media slide={slide} />
        <SlideNav count={draft.slides.length} active={active} onChange={onActive} />
      </div>

      <div className="flex items-center gap-3 bg-[#f0f2f5] px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12px] uppercase text-[#65676b]">{draft.description.trim() || "yourbrand.com"}</div>
          <div className="line-clamp-2 text-[15px] font-semibold leading-5">
            {draft.headline.trim() || <span className="text-[#8a8d91]">Your headline</span>}
          </div>
        </div>
        {draft.cta && (
          <span className="shrink-0 rounded-md bg-[#e2e5e9] px-3 py-2 text-[14px] font-semibold">{draft.cta}</span>
        )}
      </div>

      <div className="flex items-center justify-between px-3 py-2 text-[13px] text-[#65676b]">
        <span className="flex items-center gap-1">
          <span className="flex">
            <span className="h-[18px] w-[18px] rounded-full border-2 border-white bg-[#1877f2]" />
            <span className="-ml-1 h-[18px] w-[18px] rounded-full border-2 border-white bg-[#f33e58]" />
          </span>
          86
        </span>
        <span>12 comments · 4 shares</span>
      </div>
      <div className="mx-3 flex justify-around border-t border-[#ced0d4] py-1.5 text-[14px] font-semibold text-[#65676b]">
        <span className="flex items-center gap-1.5"><ThumbUp size={18} />Like</span>
        <span className="flex items-center gap-1.5"><Comment size={18} />Comment</span>
        <span className="flex items-center gap-1.5"><Share size={18} />Share</span>
      </div>
    </div>
  );
}
