import clsx from "clsx";
import type { Slide } from "@/lib/types";

export function Media({ slide, className }: { slide: Slide | undefined; className?: string }) {
  if (!slide) {
    return (
      <div className={clsx("flex h-full w-full items-center justify-center bg-oat-100 text-ink-400", className)}>
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">Your creative here</span>
      </div>
    );
  }
  if (slide.kind === "video") {
    return (
      <video
        src={slide.url}
        className={clsx("h-full w-full object-cover", className)}
        autoPlay
        muted
        loop
        playsInline
        crossOrigin="anonymous"
      />
    );
  }
  return (
    <img
      src={slide.url}
      alt={slide.name ?? ""}
      className={clsx("h-full w-full object-cover", className)}
      crossOrigin="anonymous"
      draggable={false}
    />
  );
}

export function Avatar({ url, name, size = 32, ring = false }: { url: string | null; name: string; size?: number; ring?: boolean }) {
  const initial = (name || "?").replace(/^@/, "").charAt(0).toUpperCase();
  const inner = url ? (
    <img src={url} alt="" className="h-full w-full rounded-full object-cover" crossOrigin="anonymous" />
  ) : (
    <div className="flex h-full w-full items-center justify-center rounded-full bg-ink-950 text-[0.8em] font-bold text-cream-50">
      {initial}
    </div>
  );
  return (
    <div
      className={clsx("shrink-0 rounded-full", ring && "p-[2px]")}
      style={{
        width: size,
        height: size,
        background: ring ? "linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)" : undefined,
      }}
    >
      <div className={clsx("h-full w-full rounded-full", ring && "bg-white p-[2px]")}>{inner}</div>
    </div>
  );
}

/** Splits text at ~limit chars on a word boundary for “… more” truncation. */
export function truncate(text: string, limit: number): { head: string; cut: boolean } {
  if (text.length <= limit) return { head: text, cut: false };
  const slice = text.slice(0, limit);
  const sp = slice.lastIndexOf(" ");
  return { head: (sp > limit * 0.6 ? slice.slice(0, sp) : slice).trimEnd(), cut: true };
}

export function displayHandle(h: string) {
  const v = h.trim().replace(/^@/, "");
  return v || "yourbrand";
}

export function Dots({ count, active, className }: { count: number; active: number; className?: string }) {
  if (count < 2) return null;
  return (
    <div className={clsx("flex items-center justify-center gap-1", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={clsx("h-1.5 w-1.5 rounded-full transition-colors", i === active ? "bg-[#0095f6]" : "bg-[#c7c7c7]")}
        />
      ))}
    </div>
  );
}

export function SlideNav({
  count,
  active,
  onChange,
}: {
  count: number;
  active: number;
  onChange: (i: number) => void;
}) {
  if (count < 2) return null;
  return (
    <>
      {active > 0 && (
        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => onChange(active - 1)}
          className="absolute left-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink-950 shadow"
          data-export-hide
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
      )}
      {active < count - 1 && (
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => onChange(active + 1)}
          className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink-950 shadow"
          data-export-hide
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 18l6-6-6-6" /></svg>
        </button>
      )}
    </>
  );
}

/* Small inline platform icons (kept generic, stroke style). */
const I = (d: string) =>
  function Icon({ size = 24 }: { size?: number }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    );
  };
export const Heart = I("M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z");
export const Comment = I("M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2-5.4A8.4 8.4 0 1 1 21 11.5z");
export const Send = I("M22 3L9.2 10.1M22 3l-7 18-3.7-8.4L3 9.3 22 3z");
export const Bookmark = I("M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z");
export const More = I("M5 12h.01M12 12h.01M19 12h.01");
export const Chevron = I("M9 18l6-6-6-6");
export const ThumbUp = I("M7 10v11H3V10h4zm0 0l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18 21H7");
export const Share = I("M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13");
export const Music = I("M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z");
