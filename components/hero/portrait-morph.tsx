"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Program, Mesh, Triangle, Transform, Texture } from "ogl";

import { useReducedMotion } from "@/lib/motion";
import { createRenderer, releaseRenderer } from "@/lib/webgl";

export type PortraitMorphProps = {
  srcA: string;
  srcB: string;
  alt: string;
  className?: string;
};

const VERTEX_SHADER = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uProgress;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform vec2 uOrigin;
uniform vec2 uDirection;

varying vec2 vUv;

vec2 coverUv(vec2 uv) {
  vec2 ratio = vec2(
    min((uResolution.x / uResolution.y) / (uImageSize.x / uImageSize.y), 1.0),
    min((uResolution.y / uResolution.x) / (uImageSize.y / uImageSize.x), 1.0)
  );
  return vec2(
    uv.x * ratio.x + (1.0 - ratio.x) * 0.5,
    uv.y * ratio.y + (1.0 - ratio.y) * 0.5
  );
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.0;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;

  float p = uProgress;
  float bell = 4.0 * p * (1.0 - p);

  vec2 dir = normalize(uDirection + vec2(0.0001));
  float along = dot(uv - uOrigin, dir);
  float distGradient = (along + 1.4) / 2.8;

  float warpLow = fbm(uv * 1.8 + uTime * 0.05) - 0.5;
  float warpHi = fbm(uv * 5.5 - uTime * 0.04 + 13.0) - 0.5;
  float warp = warpLow * 0.55 + warpHi * 0.18;

  float field = distGradient + warp;

  float remapped = mix(-0.25, 1.25, p);
  float edgeWidth = 0.07;
  float mask = smoothstep(remapped - edgeWidth, remapped + edgeWidth, field);
  mask = 1.0 - mask;

  vec2 perp = vec2(-dir.y, dir.x);
  float ripplePhase = (field - remapped) * 14.0;
  float ripple = sin(ripplePhase) * 0.5 + 0.5;
  float edgeBand = 1.0 - smoothstep(0.0, edgeWidth * 1.6, abs(field - remapped));
  float pushAmount = ripple * edgeBand * 0.025 * bell;
  vec2 pushUv = uv + perp * pushAmount;
  vec2 sampleUv = coverUv(pushUv);
  vec4 texA = texture2D(uTexA, sampleUv);
  vec4 texB = texture2D(uTexB, sampleUv);

  vec4 color = mix(texA, texB, mask);

  float darken = edgeBand * 0.35 * bell;
  color.rgb *= 1.0 - darken;

  gl_FragColor = color;
}
`;

function edgeDirection(x: number, y: number): [number, number] {
  const edge = Math.min(x, 1 - x, y, 1 - y);
  if (edge === x) return [1, 0];
  if (edge === 1 - x) return [-1, 0];
  return edge === y ? [0, 1] : [0, -1];
}

export function PortraitMorph({
  srcA,
  srcB,
  alt,
  className,
}: PortraitMorphProps): ReactNode {
  const containerRef = useRef<HTMLButtonElement>(null);
  const portraitRef = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const portrait = portraitRef.current;
    if (!container || !portrait || reduced) return;
    const fineHover = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    const scene = new Transform();
    const renderer = createRenderer({
      alpha: true,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
    });
    if (!renderer) return;
    const canvas = renderer.gl.canvas;
    const imageSize = [1, 1];
    let texA: Texture;
    let texB: Texture;
    let program: Program;

    try {
      const gl = renderer.gl;
      texA = new Texture(gl, { generateMipmaps: false });
      texB = new Texture(gl, { generateMipmaps: false });
      program = new Program(gl, {
        vertex: VERTEX_SHADER,
        fragment: FRAGMENT_SHADER,
        uniforms: {
          uTexA: { value: texA },
          uTexB: { value: texB },
          uProgress: { value: 0 },
          uTime: { value: 0 },
          uResolution: { value: [1, 1] },
          uImageSize: { value: imageSize },
          uOrigin: { value: [0.5, 0.5] },
          uDirection: { value: [1, 0] },
        },
        transparent: true,
      });
      if (!program.uniformLocations)
        throw new Error("Portrait shader failed to link");
      const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
      mesh.setParent(scene);
      canvas.className = "absolute inset-0 block";
      container.appendChild(canvas);
    } catch {
      releaseRenderer(renderer);
      return;
    }

    let active = true;
    let visible = false;
    let inDemoRange = false;
    let loaded = false;
    let target = 0;
    let progress = 0;
    let previousTime = performance.now();
    let raf = 0;
    let demoDelay = 0;
    let demoRelease = 0;
    let demoPlayed = fineHover;
    let lastPointer: { x: number; y: number; time: number } | null = null;

    function requestFrame() {
      if (active && loaded && visible && !raf)
        raf = requestAnimationFrame(draw);
    }

    const draw = (now: number) => {
      raf = 0;
      if (!active || !visible || !loaded) return;
      const dt = Math.max(0, Math.min((now - previousTime) / 1000, 0.05));
      previousTime = now;

      if (document.documentElement.dataset.themeDriver === "transform") {
        requestFrame();
        return;
      }

      const stiffness = target ? 2.4 : 2;
      progress += (target - progress) * (1 - Math.exp(-stiffness * dt));
      if (Math.abs(target - progress) < 0.001) progress = target;
      program.uniforms.uTime.value += dt;
      program.uniforms.uProgress.value = progress;
      renderer.render({ scene });
      if (progress !== target) requestFrame();
    };

    function setTarget(value: number) {
      target = value;
      requestFrame();
    }

    function playDemo() {
      if (demoPlayed || !inDemoRange || !loaded) return;
      demoPlayed = true;
      demoDelay = window.setTimeout(() => {
        program.uniforms.uOrigin.value = [0.58, 0.5];
        program.uniforms.uDirection.value = [-1, 0];
        setTarget(1);
        demoRelease = window.setTimeout(() => setTarget(0), 900);
      }, 280);
    }

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = container;
      if (!w || !h) return;
      renderer.setSize(w, h);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      program.uniforms.uResolution.value = [w * renderer.dpr, h * renderer.dpr];
      requestFrame();
    };
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(container);
    resize();

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || !active) return;
        visible = entry.isIntersecting;
        inDemoRange = entry.intersectionRatio >= 0.45;
        requestFrame();
        playDemo();
      },
      { threshold: [0, 0.45] }
    );
    observer.observe(container);

    const point = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      return { x, y, time: performance.now() };
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      lastPointer = point(event);
      const { x, y } = lastPointer;
      program.uniforms.uOrigin.value = [x, y];
      program.uniforms.uDirection.value = edgeDirection(x, y);
      setTarget(1);
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      lastPointer = null;
      const { x, y } = point(event);
      program.uniforms.uOrigin.value = [x, y];
      program.uniforms.uDirection.value = edgeDirection(x, y).map((v) => -v);
      setTarget(0);
    };
    const move = (event: PointerEvent) => {
      if (!lastPointer || progress >= 0.15) return;
      const next = point(event);
      const dx = next.x - lastPointer.x;
      const dy = next.y - lastPointer.y;
      const length = Math.hypot(dx, dy);
      if (next.time - lastPointer.time < 80 && length > 0.01) {
        program.uniforms.uDirection.value = [dx / length, dy / length];
      }
      lastPointer = next;
    };
    const cancelDemo = () => {
      demoPlayed = true;
      window.clearTimeout(demoDelay);
      window.clearTimeout(demoRelease);
    };
    const toggle = (event: MouseEvent) => {
      if (fineHover && event.detail && lastPointer) return;
      cancelDemo();
      const { x, y } = event.detail ? point(event) : { x: 0.56, y: 0.52 };
      program.uniforms.uOrigin.value = [x, y];
      program.uniforms.uDirection.value = edgeDirection(x, y);
      setTarget(1 - target);
    };

    if (fineHover) {
      container.addEventListener("pointerenter", enter);
      container.addEventListener("pointerleave", leave);
      container.addEventListener("pointermove", move);
    }
    container.addEventListener("click", toggle);

    const dispose = () => {
      if (!active) return;
      active = false;
      cancelDemo();
      cancelAnimationFrame(raf);
      observer.disconnect();
      sizeObserver.disconnect();
      container.removeEventListener("pointerenter", enter);
      container.removeEventListener("pointerleave", leave);
      container.removeEventListener("pointermove", move);
      container.removeEventListener("click", toggle);
      canvas.removeEventListener("webglcontextlost", dispose);
      releaseRenderer(renderer);
      setReady(false);
    };

    canvas.addEventListener("webglcontextlost", dispose);
    const wave = new window.Image();
    wave.src = srcB;
    Promise.all([portrait.decode(), wave.decode()])
      .then(() => {
        if (!active) return;
        texA.image = portrait;
        texB.image = wave;
        imageSize[0] = portrait.naturalWidth;
        imageSize[1] = portrait.naturalHeight;
        loaded = true;
        setReady(true);
        requestFrame();
        playDemo();
      })
      .catch(dispose);

    return dispose;
  }, [srcA, srcB, reduced]);

  const interactive = ready && !reduced;

  return (
    <button
      ref={containerRef}
      type="button"
      data-webgl-fallback={interactive ? undefined : ""}
      disabled={!interactive}
      aria-label={interactive ? `${alt}，切换头像状态` : alt}
      className={`focus-ring relative block h-full w-full cursor-pointer appearance-none border-0 bg-transparent p-0 grayscale disabled:cursor-default ${className ?? ""}`}
    >
      <Image
        ref={portraitRef}
        src={srcA}
        alt=""
        fill
        unoptimized
        priority
        aria-hidden="true"
        draggable={false}
        className="object-cover select-none"
      />
    </button>
  );
}
