import { useState } from "react";
import type { FormatDef } from "@/lib/formats";
import type { PostDraft } from "@/lib/types";
import { Avatar, Bookmark, Chevron, Comment, displayHandle, Dots, Heart, Media, More, Send, SlideNav, truncate } from "./shared";

export function InstagramFeed({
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
  const handle = displayHandle(draft.handle);
  const count = Math.max(draft.slides.length, 1);
  const cap = truncate(draft.caption, 110);

  return (
    <div className="platform bg-white text-[13px] leading-[18px] text-[#0c1014]">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <Avatar url={draft.avatarUrl} name={handle} size={32} ring />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{handle}</div>
          <div className="truncate text-[11px] leading-[14px] text-[#737373]">{draft.location.trim() || "Sponsored"}</div>
        </div>
        <More size={20} />
      </div>

      <div className="relative w-full overflow-hidden bg-[#efefef]" style={{ aspectRatio: String(format.ratio) }}>
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{ width: `${count * 100}%`, transform: `translateX(-${(active * 100) / count}%)` }}
        >
          {(draft.slides.length ? draft.slides : [undefined]).map((s, i) => (
            <div key={s?.id ?? i} className="h-full" style={{ width: `${100 / count}%` }}>
              <Media slide={s} />
            </div>
          ))}
        </div>
        {count > 1 && (
          <div className="absolute right-3 top-3 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
            {active + 1}/{count}
          </div>
        )}
        <SlideNav count={count} active={active} onChange={onActive} />
      </div>

      {draft.cta && (
        <div className="flex items-center justify-between border-b border-[#efefef] bg-white px-3 py-2.5 font-semibold text-[#0095f6]">
          <span>{draft.cta}</span>
          <Chevron size={16} />
        </div>
      )}

      <div className="relative flex items-center px-3 pb-1 pt-2.5">
        <div className="flex items-center gap-3.5">
          <Heart />
          <Comment />
          <Send />
        </div>
        <Dots count={count} active={active} className="absolute left-1/2 -translate-x-1/2" />
        <div className="ml-auto">
          <Bookmark />
        </div>
      </div>

      <div className="px-3 pb-3">
        <div className="font-semibold">1,284 likes</div>
        {draft.caption ? (
          <p className="mt-1 whitespace-pre-line break-words">
            <span className="mr-1 font-semibold">{handle}</span>
            {expanded ? draft.caption : cap.head}
            {cap.cut && !expanded && (
              <>
                {"… "}
                <button type="button" className="text-[#737373]" onClick={() => setExpanded(true)}>
                  more
                </button>
              </>
            )}
          </p>
        ) : (
          <p className="mt-1 text-[#a8a8a8]">
            <span className="mr-1 font-semibold text-[#0c1014]">{handle}</span>Your caption appears here.
          </p>
        )}
        <div className="mt-1.5 text-[11px] uppercase tracking-wide text-[#737373]">2 hours ago</div>
      </div>
    </div>
  );
}
