import {
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { useReducedMotion } from "@/lib/motion";
import type { LensMessage } from "./nav-lens.worker";

const PAD = 16;
const HEIGHT = 96;
const PREVIEW_MS = 320;
const DRAG_PX = 4;

function getPalette(root: HTMLElement, pill: HTMLElement) {
  const probe = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!probe) throw new Error("No canvas");
  const base = getComputedStyle(root.parentElement!).backgroundColor;
  // Blend the translucent brand token with the real theme surface.
  const rgb = (css: string) => {
    probe.fillStyle = base;
    probe.fillRect(0, 0, 1, 1);
    probe.fillStyle = css;
    probe.fillRect(0, 0, 1, 1);
    return Array.from(
      probe.getImageData(0, 0, 1, 1).data.slice(0, 3),
      (n) => n / 255
    );
  };
  return {
    track: rgb(base),
    pill: rgb(getComputedStyle(pill).backgroundColor),
    ink: rgb(getComputedStyle(root).color),
  };
}

function paintLabels(root: HTMLElement, tab: number) {
  const dpr = Math.min(devicePixelRatio, 2);
  const strip = new OffscreenCanvas(
    Math.round((root.offsetWidth + PAD * 2) * dpr),
    Math.round(HEIGHT * dpr)
  );
  const ctx = strip.getContext("2d");
  if (!ctx) throw new Error("No text canvas");
  ctx.scale(dpr, dpr);
  const font = getComputedStyle(root);
  ctx.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
  ctx.textAlign = "center";
  root.querySelectorAll("a").forEach((link, index) => {
    const label = link.textContent ?? "";
    const metrics = ctx.measureText(label);
    const baseline =
      (HEIGHT +
        metrics.fontBoundingBoxAscent -
        metrics.fontBoundingBoxDescent) /
      2;
    ctx.fillText(label, PAD + (index + 0.5) * tab, baseline);
  });
  return strip.transferToImageBitmap();
}

function attachLens(root: HTMLElement, pill: HTMLElement, index: number) {
  if (
    !window.Worker ||
    !window.OffscreenCanvas ||
    !HTMLCanvasElement.prototype.transferControlToOffscreen
  )
    return;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.left = `-${PAD}px`;
  canvas.style.top = `${(root.offsetHeight - HEIGHT) / 2}px`;
  canvas.style.width = `${root.offsetWidth + PAD * 2}px`;
  canvas.style.height = `${HEIGHT}px`;
  const tab = pill.offsetWidth;
  const bitmap = paintLabels(root, tab);
  const worker = new Worker(new URL("./nav-lens.worker.ts", import.meta.url), {
    type: "module",
  });
  let ready = false;
  let held = false;
  let sequence = 0;
  let target = index;
  const colors = () => getPalette(root, pill);
  const send = (message: LensMessage, transfer: Transferable[] = []) =>
    worker.postMessage(message, transfer);
  const rest = () => {
    held = false;
    delete root.dataset.moving;
  };
  const dispose = () => {
    ready = false;
    observer.disconnect();
    worker.terminate();
    canvas.remove();
    rest();
  };
  const reset = () => {
    sequence++;
    rest();
    send({ type: "reset", index: target, colors: colors() });
  };
  // Lenis also changes <html> classes when a route scrolls back to the top.
  let dark = document.documentElement.classList.contains("dark");
  const observer = new MutationObserver(() => {
    const next = document.documentElement.classList.contains("dark");
    if (dark === next) return;
    dark = next;
    reset();
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  worker.onerror = dispose;
  worker.onmessage = ({ data }) => {
    if (data === "fallback") dispose();
    else if (data === "ready") {
      ready = true;
      root.append(canvas);
      reset();
    }
    // Keep the flat selection until the first image is actually available.
    else if (data.drawn === sequence) root.dataset.moving = "true";
    else if (data.done === sequence) rest();
  };
  try {
    const offscreen = canvas.transferControlToOffscreen();
    send(
      {
        type: "init",
        canvas: offscreen,
        bitmap,
        height: HEIGHT,
        pad: PAD,
        tab,
        colors: colors(),
        index,
      },
      [offscreen, bitmap]
    );
  } catch {
    dispose();
    return;
  }

  return {
    dispose,
    select(next: number) {
      if (next === target && !held) return;
      const previous = target;
      target = next;
      if (!ready) return;
      if (next < 0 || previous < 0) {
        reset();
        return;
      }
      held = false;
      send({ type: "select", index: next, sequence: ++sequence });
    },
    hold(point: [number, number]) {
      if (!ready || target < 0) return;
      held = true;
      send({ type: "hold", point, sequence: ++sequence });
    },
    preview(position: number) {
      if (held) send({ type: "preview", position });
    },
    drag(position: number, point: [number, number]) {
      if (!held) return false;
      send({ type: "drag", position, point });
      return true;
    },
    release() {
      if (!held) return;
      held = false;
      send({ type: "release" });
    },
  };
}

export function useNavLens(
  activeIndex: number,
  root: RefObject<HTMLDivElement | null>,
  pill: RefObject<HTMLSpanElement | null>
) {
  const reduced = useReducedMotion();
  const lens = useRef<ReturnType<typeof attachLens>>(undefined);
  const cancelGesture = useRef<(() => void) | null>(null);
  const grace = useRef(0);
  const dragged = useRef(false);
  const selected = useRef(activeIndex);

  useLayoutEffect(() => {
    selected.current = activeIndex;
    lens.current?.select(activeIndex);
  }, [activeIndex]);

  useEffect(() => {
    const forced = window.matchMedia("(forced-colors: active)");
    const detach = () => {
      cancelGesture.current?.();
      window.clearTimeout(grace.current);
      lens.current?.dispose();
      lens.current = undefined;
    };
    const setup = () => {
      detach();
      if (reduced || forced.matches || !root.current || !pill.current) return;
      try {
        lens.current = attachLens(root.current, pill.current, selected.current);
      } catch {
        // Canvas or worker creation can be blocked. Keep the CSS selection.
      }
    };
    setup();
    forced.addEventListener("change", setup);
    return () => {
      forced.removeEventListener("change", setup);
      detach();
    };
  }, [reduced, root, pill]);

  const select = (index: number) => {
    window.clearTimeout(grace.current);
    lens.current?.select(index);
  };

  const press = (event: ReactPointerEvent, index: number) => {
    const strip = root.current;
    if (
      !strip ||
      cancelGesture.current ||
      event.button !== 0 ||
      !event.isPrimary
    )
      return;
    dragged.current = false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;

    window.clearTimeout(grace.current);
    const { pointerId, clientX: startX, clientY: startY } = event;
    const links = strip.querySelectorAll("a");
    const { left, width, top, height } = strip.getBoundingClientRect();
    const tab = width / links.length;
    const point = (x: number, y: number): [number, number] => [
      x - left,
      y - top - height / 2,
    ];
    // Fractional tab coordinates keep the lens between labels until release.
    const position = (x: number) =>
      Math.max(0, Math.min(links.length - 1, (x - left) / tab - 0.5));
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    // Always lift the existing selection. A long hold may slide it toward
    // the pointer, but never replace it with a second lens at the destination.
    lens.current?.hold(point(startX, startY));
    const previewTimer =
      index === activeIndex
        ? undefined
        : window.setTimeout(
            () => lens.current?.preview(position(startX)),
            PREVIEW_MS
          );

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!dragged.current) {
        if (Math.abs(e.clientX - startX) < DRAG_PX) return;
        dragged.current = true;
        // Capture only a drag. Normal taps and modified clicks stay native links.
        strip.setPointerCapture(pointerId);
        strip.dataset.dragging = "true";
        window.clearTimeout(previewTimer);
      }
      const x = position(e.clientX);
      if (!lens.current?.drag(x, point(e.clientX, e.clientY)) && !reduced) {
        strip.style.setProperty("--drag-x", `${x * 100}%`);
      }
    };
    const finish = (e?: PointerEvent) => {
      if (e && e.pointerId !== pointerId) return;
      controller.abort();
      cancelGesture.current = null;
      window.clearTimeout(previewTimer);
      delete strip.dataset.dragging;
      strip.style.removeProperty("--drag-x");
      if (!e || e.type !== "pointerup") {
        lens.current?.release();
      } else if (dragged.current) {
        const destination = Math.round(position(e.clientX));
        select(destination);
        if (destination !== selected.current) links[destination]?.click();
      } else {
        // Allow the native click to choose the link before canceling a hold.
        grace.current = window.setTimeout(() => lens.current?.release(), 80);
      }
    };
    cancelGesture.current = () => finish();
    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", finish, options);
    window.addEventListener("pointercancel", finish, options);
    window.addEventListener("blur", cancelGesture.current, {
      signal: controller.signal,
    });
  };

  return {
    press,
    select,
    guardClick(event: ReactMouseEvent) {
      // Some browsers synthesize a second click on the starting link after drag.
      if (dragged.current && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
        dragged.current = false;
      }
    },
  };
}
