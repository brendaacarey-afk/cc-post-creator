import { useRef, useState } from "react";
import clsx from "clsx";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ImagePlus, X, Film } from "lucide-react";
import type { FormatDef } from "@/lib/formats";
import type { Slide } from "@/lib/types";
import { uid } from "@/lib/ids";

const MAX_MB = 50;

function Thumb({
  slide,
  index,
  active,
  onSelect,
  onRemove,
}: {
  slide: Slide;
  index: number;
  active: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: slide.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={clsx(
        "group relative aspect-square overflow-hidden rounded-[10px] border-2 bg-oat-100",
        active ? "border-indigo-500" : "border-transparent",
        isDragging && "z-10 opacity-80 shadow-[var(--shadow-card-lg)]",
      )}
    >
      <button type="button" onClick={onSelect} className="block h-full w-full" aria-label={`Show slide ${index + 1}`}>
        {slide.kind === "video" ? (
          <video src={slide.url} className="h-full w-full object-cover" muted playsInline />
        ) : (
          <img src={slide.url} alt="" className="h-full w-full object-cover" draggable={false} />
        )}
      </button>
      <span className="absolute left-1.5 top-1.5 rounded-full bg-ink-950/80 px-1.5 text-[10px] font-bold text-cream-50">{index + 1}</span>
      {slide.kind === "video" && <Film size={14} className="absolute bottom-1.5 left-1.5 text-white drop-shadow" />}
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Drag slide ${index + 1}`}
        className="absolute bottom-1 right-1 cursor-grab rounded bg-white/90 p-0.5 text-ink-950 opacity-0 shadow transition-opacity group-hover:opacity-100 focus:opacity-100 active:cursor-grabbing"
      >
        <GripVertical size={14} />
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove slide ${index + 1}`}
        className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-ink-950 opacity-0 shadow transition-opacity group-hover:opacity-100 focus:opacity-100"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export function SlideManager({
  format,
  slides,
  active,
  onChange,
  onActive,
}: {
  format: FormatDef;
  slides: Slide[];
  active: number;
  onChange: (slides: Slide[]) => void;
  onActive: (i: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const room = format.maxSlides - slides.length;
  const accept = format.acceptsVideo ? "image/*,video/mp4,video/webm,video/quicktime" : "image/*";

  function add(files: FileList | File[]) {
    setError(null);
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") || (format.acceptsVideo && f.type.startsWith("video/")));
    if (list.length === 0) {
      setError(format.acceptsVideo ? "Use an image or an MP4, WebM or MOV video." : "Use an image file (JPG, PNG or WebP).");
      return;
    }
    const tooBig = list.find((f) => f.size > MAX_MB * 1024 * 1024);
    if (tooBig) {
      setError(`${tooBig.name} is over ${MAX_MB} MB.`);
      return;
    }
    const replace = format.maxSlides === 1;
    const take = replace ? list.slice(0, 1) : list.slice(0, Math.max(room, 0));
    if (!replace && list.length > room) setError(`This placement holds up to ${format.maxSlides}. Added the first ${take.length}.`);
    const next: Slide[] = take.map((f) => ({
      id: uid(),
      url: URL.createObjectURL(f),
      kind: f.type.startsWith("video/") ? "video" : "image",
      name: f.name,
    }));
    if (replace) {
      onChange(next);
      onActive(0);
    } else {
      onChange([...slides, ...next]);
      if (slides.length === 0) onActive(0);
    }
  }

  function onDragEnd(e: DragEndEvent) {
    const { active: a, over: o } = e;
    if (!o || a.id === o.id) return;
    const from = slides.findIndex((s) => s.id === a.id);
    const to = slides.findIndex((s) => s.id === o.id);
    onChange(arrayMove(slides, from, to));
    onActive(to);
  }

  const canAdd = format.maxSlides === 1 || room > 0;

  return (
    <div>
      {canAdd && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            add(e.dataTransfer.files);
          }}
          className={clsx(
            "flex w-full flex-col items-center justify-center gap-2 rounded-[14px] border-2 border-dashed px-6 py-8 text-center transition-colors",
            over ? "border-indigo-500 bg-indigo-100/50" : "border-ink-200 bg-cream-50 hover:border-ink-400",
          )}
        >
          <ImagePlus size={22} className="text-ink-600" />
          <span className="font-semibold">
            {slides.length && format.maxSlides === 1 ? "Replace creative" : "Drop files or click to upload"}
          </span>
          <span className="text-sm text-ink-600">
            {format.exportSize.w}×{format.exportSize.h} px recommended
            {format.acceptsVideo ? ". Images or video." : "."}
            {format.maxSlides > 1 ? ` Up to ${format.maxSlides}.` : ""}
          </span>
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={format.maxSlides > 1}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) add(e.target.files);
          e.target.value = "";
        }}
      />
      {error && <p className="mt-2 text-sm font-semibold text-[#9a3c12]">{error}</p>}

      {slides.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={slides.map((s) => s.id)} strategy={rectSortingStrategy}>
            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-5">
              {slides.map((s, i) => (
                <Thumb
                  key={s.id}
                  slide={s}
                  index={i}
                  active={i === active}
                  onSelect={() => onActive(i)}
                  onRemove={() => {
                    const next = slides.filter((x) => x.id !== s.id);
                    onChange(next);
                    onActive(Math.max(0, Math.min(active, next.length - 1)));
                  }}
                />
              ))}
            </div>
          </SortableContext>
          {slides.length > 1 && <p className="mt-2 text-xs text-ink-600">Drag the handle to reorder.</p>}
        </DndContext>
      )}
    </div>
  );
}
