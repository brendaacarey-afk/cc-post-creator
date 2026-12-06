import type { FormatDef } from "@/lib/formats";
import type { PostDraft } from "@/lib/types";
import { Avatar, Comment, displayHandle, Heart, Media, More, Music, Send, SlideNav, truncate } from "./shared";

export function InstagramVertical({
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
  const handle = displayHandle(draft.handle);
  const isStory = format.id === "ig_story";
  const count = Math.max(draft.slides.length, 1);
  const cap = truncate(draft.caption, isStory ? 90 : 60);

  return (
    <div className="platform relative w-full overflow-hidden bg-black text-white" style={{ aspectRatio: String(format.ratio) }}>
      <Media slide={draft.slides[active]} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/5 bg-gradient-to-b from-black/45 to-black/0" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/65 to-black/0" />

      {isStory && (
        <div className="absolute inset-x-2 top-2 flex gap-1">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="h-[2px] flex-1 overflow-hidden rounded bg-white/40">
              <div className="h-full bg-white" style={{ width: i < active ? "100%" : i === active ? "45%" : "0%" }} />
            </div>
          ))}
        </div>
      )}

      <div className={`absolute inset-x-3 flex items-center gap-2 ${isStory ? "top-5" : "top-3"}`}>
        {isStory ? (
          <>
            <Avatar url={draft.avatarUrl} name={handle} size={28} />
            <span className="text-[13px] font-semibold">{handle}</span>
            <span className="text-[12px] text-white/80">Sponsored</span>
            <span className="ml-auto"><More size={20} /></span>
          </>
        ) : (
          <span className="text-[17px] font-bold">Reels</span>
        )}
      </div>

      <SlideNav count={draft.slides.length} active={active} onChange={onActive} />

      {!isStory && (
        <div className="absolute bottom-24 right-3 flex flex-col items-center gap-5 text-[11px] font-semibold">
          <div className="flex flex-col items-center gap-1"><Heart size={26} />4.8K</div>
          <div className="flex flex-col items-center gap-1"><Comment size={26} />212</div>
          <div className="flex flex-col items-center gap-1"><Send size={26} />Share</div>
          <More size={22} />
        </div>
      )}

      <div className="absolute inset-x-3 bottom-3">
        {!isStory && (
          <>
            <div className="mb-2 flex items-center gap-2">
              <Avatar url={draft.avatarUrl} name={handle} size={28} />
              <span className="text-[13px] font-semibold">{handle}</span>
              <span className="text-[11px] text-white/80">· Sponsored</span>
            </div>
            <p className="mb-2 max-w-[80%] whitespace-pre-line text-[13px] leading-[17px]">
              {draft.caption ? `${cap.head}${cap.cut ? "… more" : ""}` : <span className="text-white/60">Your caption</span>}
            </p>
            <div className="mb-2 flex items-center gap-1.5 text-[12px] text-white/90">
              <Music size={13} /> Original audio
            </div>
          </>
        )}
        {isStory && draft.caption && (
          <p className="mb-4 text-center text-[17px] font-bold leading-6 drop-shadow">{cap.head}</p>
        )}
        {draft.cta && (
          <div
            className={
              isStory
                ? "mx-auto flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-[#0c1014]"
                : "w-full rounded-md bg-white/20 py-2 text-center text-[13px] font-semibold backdrop-blur"
            }
          >
            {draft.cta}
          </div>
        )}
      </div>
    </div>
  );
}
