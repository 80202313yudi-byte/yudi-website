// GlassLens motion adapted from bilalgursen/liquid-glass, MIT.
// See public/licenses/liquid-glass.txt. Only a horizontal link strip is drawn.
import { Mesh, Program, Renderer, Texture, Triangle } from "ogl";
import { fragment, vertex } from "./nav-lens-shader";

type Palette = {
  track: number[];
  ink: number[];
  pill: number[];
};

export type LensMessage =
  | {
      type: "init";
      canvas: OffscreenCanvas;
      bitmap: ImageBitmap;
      height: number;
      pad: number;
      tab: number;
      colors: Palette;
      index: number;
    }
  | { type: "select"; index: number; sequence: number }
  | { type: "hold"; point: [number, number]; sequence: number }
  | { type: "preview"; position: number }
  | { type: "drag"; position: number; point: [number, number] }
  | { type: "release" }
  | { type: "reset"; index: number; colors: Palette };

type Spring = { x: number; v: number };

// Closed-form step: keep the previous velocity even when reversing mid-slide.
function stepSpring(
  s: Spring,
  target: number,
  { omega, zeta }: { omega: number; zeta: number },
  dt: number
) {
  const d = s.x - target;
  if (zeta > 0.9995) {
    const b = s.v + omega * d;
    const e = Math.exp(-omega * dt);
    s.x = target + (d + b * dt) * e;
    s.v = (s.v - omega * b * dt) * e;
  } else {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const b = (s.v + zeta * omega * d) / wd;
    const e = Math.exp(-zeta * omega * dt);
    const cos = Math.cos(wd * dt);
    const sin = Math.sin(wd * dt);
    const x = (d * cos + b * sin) * e;
    s.x = target + x;
    s.v = e * wd * (b * cos - d * sin) - zeta * omega * x;
  }
  // Thresholds scale with the target so pixel springs do not idle on an invisible tail.
  const scale = Math.max(1, Math.abs(target));
  const settled =
    Math.abs(s.x - target) < 5e-4 * scale && Math.abs(s.v) < 0.005 * scale;
  if (settled) {
    s.x = target;
    s.v = 0;
  }
  return !settled;
}

function createLens({
  canvas,
  bitmap,
  height,
  pad,
  tab,
  colors,
  index,
}: Extract<LensMessage, { type: "init" }>) {
  if (typeof requestAnimationFrame !== "function") return null;
  const options = { alpha: true, depth: false, premultipliedAlpha: true };
  if (!canvas.getContext("webgl2", options)) return null;
  const renderer = new Renderer({
    // OGL supports worker canvases and bitmaps but its types only list DOM elements.
    canvas: canvas as unknown as HTMLCanvasElement,
    width: bitmap.width,
    height: bitmap.height,
    ...options,
  });
  const { gl } = renderer;
  const texture = new Texture(gl, {
    image: bitmap as unknown as HTMLImageElement,
    flipY: false,
    minFilter: gl.LINEAR_MIPMAP_LINEAR,
  });
  const unit = (canvas.height / height) * 0.5;
  const u = {
    labels: { value: texture },
    size: { value: [canvas.width, canvas.height] },
    unit: { value: unit },
    center: { value: [0, height] },
    halfSize: { value: [tab, 40] },
    track: { value: colors.track },
    ink: { value: colors.ink },
    pill: { value: colors.pill },
    light: { value: [0, -1] },
    touchPoint: { value: [0, 0] },
    open: { value: 0 },
    landing: { value: 0 },
    contact: { value: 0 },
  };
  const program = new Program(gl, {
    vertex,
    fragment,
    uniforms: u,
    depthTest: false,
    depthWrite: false,
  });
  if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) return null;
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
  const draw = () => renderer.render({ scene: mesh, frustumCull: false });
  const clear = () => gl.clear(gl.COLOR_BUFFER_BIT);
  // Compile and upload once, before the first click.
  draw();
  bitmap.close();
  clear();
  canvas.addEventListener("webglcontextlost", () => postMessage("fallback"));

  let target = index;
  const slide = { omega: 14, zeta: 0.75 };
  const drag = { omega: 40, zeta: 0.999 };
  const press = { omega: 16, zeta: 0.6 };
  const pos = { x: index, v: 0 };
  const swell = { x: 0, v: 0 };
  const light = { x: 0, v: 0 };
  const contact = { x: 0, v: 0 };
  let pointer: [number, number] | null = null;
  let touching = false;
  let held = false;
  let dragging = false;
  let traveling = false;
  let flash = 0;
  let last = 0;
  let raf = 0;
  let sequence = 0;
  let drawn = 0;
  let selected = index;

  function reset() {
    cancelAnimationFrame(raf);
    raf = last = flash = 0;
    held = dragging = traveling = false;
    touching = false;
    pointer = null;
    pos.x = target = selected;
    pos.v = 0;
    for (const spring of [swell, light, contact]) spring.x = spring.v = 0;
  }

  const wake = () => {
    if (!raf) raf = requestAnimationFrame(step);
  };

  function step(now: number) {
    raf = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    const moving = stepSpring(pos, target, dragging ? drag : slide, dt);
    const away = !dragging && Math.abs(target - pos.x) > 0.06;
    if (traveling && !away && !held) flash = 0.05;
    traveling = away;
    const swelling = stepSpring(swell, held || away ? 1 : 0, press, dt);
    stepSpring(
      light,
      flash > 0 ? 1 : 0,
      { omega: flash > 0 ? 90 : 11, zeta: 1 },
      dt
    );
    // Once a press reaches the glass, its pool of light stays on that spot.
    const dx = pointer ? pointer[0] - (pos.x + 0.5) * tab : 0;
    const dy = pointer?.[1] ?? 0;
    if (held && !touching && Math.abs(dx) <= tab / 2 && Math.abs(dy) <= 24) {
      touching = true;
      u.touchPoint.value[0] = dx * 2;
      u.touchPoint.value[1] = dy * 2;
    }
    stepSpring(
      contact,
      touching ? 1 : 0,
      touching ? { omega: 26, zeta: 0.8 } : { omega: 15, zeta: 1 },
      dt
    );
    flash = Math.max(0, flash - dt);
    // Stop once the remaining light is less than one display level.
    const animating =
      moving ||
      swelling ||
      flash > 0 ||
      light.x > 0.009 ||
      Math.abs(contact.x - Number(touching)) > 0.004;
    if (!animating && !held) {
      reset();
      postMessage({ done: sequence });
      return;
    }

    const p = Math.min(1.15, Math.max(-0.12, swell.x));
    const open = Math.max(0, Math.min(p, 1));
    u.center.value[0] = 2 * (pad + (pos.x + 0.5) * tab);
    u.halfSize.value[0] = tab * (1 + 0.12 * p);
    u.halfSize.value[1] = 40 * (1 + 0.35 * p);
    u.open.value = open;
    const distance = Math.hypot(dx, dy);
    u.light.value[0] = distance > 0.5 ? dx / distance : 0;
    u.light.value[1] = distance > 0.5 ? dy / distance : -1;
    // A smaller lift than on the neutral demo keeps the brand label legible.
    u.landing.value = Math.max(0, light.x) * 0.48;
    u.contact.value = (u.track.value[1]! > 0.6 ? 0.3 : 0.16) * Math.min(1, contact.x);
    draw();
    if (drawn !== sequence) {
      drawn = sequence;
      postMessage({ drawn });
    }
    if (animating) wake();
    else last = 0;
  }

  return (msg: Exclude<LensMessage, { type: "init" }>) => {
    if (msg.type === "reset") {
      selected = msg.index;
      reset();
      u.track.value = msg.colors.track;
      u.ink.value = msg.colors.ink;
      u.pill.value = msg.colors.pill;
      clear();
      return;
    }
    // Retarget the same spring from rest, mid-flight or while being dragged.
    // Only reset() places the lens directly at a link center.
    if (msg.type === "drag" || msg.type === "preview") {
      if (!held) return;
      dragging = msg.type === "drag";
      if (msg.type === "drag") pointer = msg.point;
      target = msg.position;
    } else {
      if (msg.type !== "release") sequence = msg.sequence;
      held = msg.type === "hold";
      dragging = touching = false;
      pointer = msg.type === "hold" ? msg.point : null;
      if (msg.type === "select") selected = msg.index;
      target = selected;
    }
    wake();
  };
}

let update: ReturnType<typeof createLens> = null;
self.onmessage = ({ data }: MessageEvent<LensMessage>) => {
  if (data.type === "init") {
    update = createLens(data);
    postMessage(update ? "ready" : "fallback");
  } else update?.(data);
};
