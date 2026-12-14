"use client";

import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
} from "lucide-react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";

import GradualBlur from "@/components/ui/gradual-blur";
import { NoOrphanText } from "@/components/ui/no-orphan-text";
import { useReducedMotion } from "@/lib/motion";
import type { ProjectImage } from "@/lib/projects";

type ProjectImageLightboxProps = {
  galleryImages: ProjectImage[];
  galleryIndex: number;
  priority?: boolean;
  large?: boolean;
  edgeBlur?: boolean;
};

type ImageTransform = {
  scale: number;
  x: number;
  y: number;
};

export function ProjectImageLightbox({
  galleryImages,
  galleryIndex,
  priority = false,
  large = false,
  edgeBlur = false,
}: ProjectImageLightboxProps): ReactNode {
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const image = galleryImages[galleryIndex];
  if (!image) return null;

  return (
    <>
      <figure className="border-foreground/8 bg-background overflow-hidden rounded-3xl border p-2 shadow-sm">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`放大查看：${image.alt}`}
          className={`focus-ring group ring-foreground/5 bg-foreground/5 relative block w-full cursor-zoom-in overflow-hidden rounded-[1.35rem] ring-1 ${
            large ? "aspect-[16/10]" : "aspect-[4/3]"
          }`}
        >
          <Image
            src={image.src}
            alt={image.alt}
            fill
            unoptimized
            priority={priority}
            sizes={
              large
                ? "(min-width: 1280px) 1100px, 100vw"
                : "(min-width: 1024px) 520px, (min-width: 768px) 48vw, 100vw"
            }
            className={`object-cover transition-transform ${
              prefersReducedMotion
                ? "duration-0"
                : "duration-500 group-hover:scale-[1.015]"
            }`}
          />
          {edgeBlur ? (
            <GradualBlur
              height="4.25rem"
              strength={0.85}
              layers={4}
              opacity={0.48}
              zIndex={2}
            />
          ) : null}
          <span className="bg-background/80 text-foreground/70 border-foreground/8 pointer-events-none absolute right-3 bottom-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>
        {image.caption ? (
          <figcaption className="text-foreground/65 px-2 pt-3 pb-1 text-[13px] leading-relaxed">
            <NoOrphanText text={image.caption} tailLength={5} />
          </figcaption>
        ) : null}
      </figure>

      {isOpen && (
        <ImageDialog
          gallery={galleryImages}
          initialIndex={galleryIndex}
          onDismiss={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

const INITIAL = { scale: 1, x: 0, y: 0 };
const ZOOM_STEP = 1.12;
const MAX_SCALE = 4;
const ACTION_STYLE =
  "focus-ring inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/75";

function clamp(value: number, limit: number): number {
  return Math.min(Math.max(value, -limit), limit);
}

// The contained image can be much smaller than the viewport along one axis.
function constrain(
  image: HTMLImageElement,
  { x, y, scale }: ImageTransform
): ImageTransform {
  const {
    clientWidth: width,
    clientHeight: height,
    naturalWidth,
    naturalHeight,
  } = image;
  if (!naturalWidth || !naturalHeight || scale <= 1.02) return INITIAL;
  const fit = Math.min(width / naturalWidth, height / naturalHeight) * scale;
  return {
    scale,
    x: clamp(x, Math.max(0, (naturalWidth * fit - width) / 2)),
    y: clamp(y, Math.max(0, (naturalHeight * fit - height) / 2)),
  };
}

function ImageDialog({
  gallery,
  initialIndex,
  onDismiss,
}: {
  gallery: ProjectImage[];
  initialIndex: number;
  onDismiss: () => void;
}): ReactNode {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewportRef = useRef<HTMLButtonElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const moved = useRef(false);
  const [index, setIndex] = useState(initialIndex);
  const [transform, setTransform] = useState(INITIAL);
  const [dragging, setDragging] = useState(false);
  const reduced = useReducedMotion();
  const image = gallery[index] ?? gallery[initialIndex];
  const zoomed = transform.scale > 1;
  const zoomLabel = zoomed ? "重置" : "放大至 200%";

  function toggleZoom() {
    setTransform(zoomed ? INITIAL : { ...INITIAL, scale: 2 });
  }

  function changeImage(step: number) {
    drag.current = null;
    setDragging(false);
    setTransform(INITIAL);
    setIndex((i) => (i + step + gallery.length) % gallery.length);
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      root.style.overflow = overflow;
    };
  }, []);

  const zoom = useCallback(
    (factor: number, clientX: number, clientY: number) => {
      const photo = imageRef.current;
      const viewport = viewportRef.current;
      if (!photo || !viewport) return;
      const rect = viewport.getBoundingClientRect();
      const x = clientX - rect.left - rect.width / 2;
      const y = clientY - rect.top - rect.height / 2;
      setTransform((current) => {
        const scale = Math.min(current.scale * factor, MAX_SCALE);
        const ratio = scale / current.scale;
        return constrain(photo, {
          scale,
          x: x - (x - current.x) * ratio,
          y: y - (y - current.y) * ratio,
        });
      });
    },
    []
  );

  useEffect(() => {
    const viewport = viewportRef.current!;
    function onWheel(event: WheelEvent) {
      if (event.deltaY === 0 || event.shiftKey || drag.current) return;
      event.preventDefault();
      zoom(
        event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP,
        event.clientX,
        event.clientY
      );
    }
    const resize = new ResizeObserver(() => {
      const photo = imageRef.current;
      if (photo) setTransform((current) => constrain(photo, current));
    });
    resize.observe(viewport);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      viewport.removeEventListener("wheel", onWheel);
      resize.disconnect();
    };
  }, [zoom]);

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    moved.current = false;
    if (!zoomed) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX - transform.x,
      y: event.clientY - transform.y,
    };
  }

  function pan(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current;
    const photo = imageRef.current;
    if (!start || start.id !== event.pointerId || !photo) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (!moved.current && Math.hypot(x - transform.x, y - transform.y) < 4)
      return;
    moved.current = true;
    setDragging(true);
    setTransform(constrain(photo, { x, y, scale: transform.scale }));
  }

  if (!image) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label="作品图片放大查看"
      data-lenis-prevent=""
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none items-center justify-center overflow-hidden border-0 bg-black/88 px-4 py-5 text-white backdrop-blur-sm backdrop:bg-transparent open:flex sm:px-8"
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
          return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        changeImage(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div className="relative flex h-full w-full max-w-7xl flex-col gap-3">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="关闭图片查看"
            title="关闭图片查看"
            className={`${ACTION_STYLE} col-start-3 row-start-1 justify-self-end`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="col-start-1 row-start-1 justify-self-start rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white/80"
          >
            {index + 1} / {gallery.length}
          </span>
          <button
            type="button"
            onClick={toggleZoom}
            aria-label={zoomLabel}
            title={zoomLabel}
            className="focus-ring col-start-2 row-start-1 inline-flex h-11 w-24 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 text-xs font-medium text-white/90 tabular-nums transition-colors hover:bg-white/20"
          >
            {zoomed ? (
              <RotateCcw size={16} aria-hidden />
            ) : (
              <ZoomIn size={16} aria-hidden />
            )}
            <span>{Math.round(transform.scale * 100)}%</span>
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center">
          <button
            ref={viewportRef}
            type="button"
            aria-label={`${zoomed ? "还原" : "放大"}：${image.alt}`}
            className={`focus-ring relative h-full max-h-[78vh] w-full touch-none overflow-hidden select-none ${
              zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
            }`}
            onClick={(event) => {
              if (event.detail && moved.current) return;
              if (!zoomed && event.detail)
                zoom(2, event.clientX, event.clientY);
              else toggleZoom();
            }}
            onPointerDown={startDrag}
            onPointerMove={pan}
            onLostPointerCapture={(event) => {
              if (drag.current?.id !== event.pointerId) return;
              drag.current = null;
              setDragging(false);
            }}
          >
            <Image
              ref={imageRef}
              key={image.src}
              src={image.src}
              alt={image.alt}
              fill
              unoptimized
              sizes="100vw"
              draggable={false}
              className="pointer-events-none object-contain"
              style={{
                transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
                transition:
                  dragging || reduced ? "none" : "transform 180ms ease-out",
              }}
            />
          </button>
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => changeImage(-1)}
                aria-label="查看上一张图片"
                title="查看上一张图片"
                className={`${ACTION_STYLE} absolute left-0 sm:left-2`}
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => changeImage(1)}
                aria-label="查看下一张图片"
                title="查看下一张图片"
                className={`${ACTION_STYLE} absolute right-0 sm:right-2`}
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        <div className="mx-auto max-w-3xl rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center text-sm leading-relaxed text-white/80">
          <NoOrphanText text={image.caption ?? image.alt} tailLength={5} />
        </div>
      </div>
    </dialog>
  );
}
