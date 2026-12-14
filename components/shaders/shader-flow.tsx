"use client";

import { Mesh, Program, Transform, Triangle } from "ogl";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useReducedMotion } from "@/lib/motion";
import { createRenderer, releaseRenderer } from "@/lib/webgl";

export type ShaderFlowProps = {
  flowSpeed?: [number, number];
  iterations?: number;
  scale?: number;
  brightness?: number;
};

const VS = `attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}`;

const FS = `precision highp float;
uniform vec2 uR;
uniform float uT;
uniform vec2 uV;
uniform float uS;
uniform float uTw;
uniform float uDe;
uniform float uMs;
uniform float uB;
uniform int uIt;
uniform vec3 uColorLow;
uniform vec3 uColorHigh;
uniform vec3 uBgColor;
uniform vec4 uFadeShape;

float h(vec2 p){
  return sin(p.x+sin(p.y+uT*uV.x))*sin(p.y*p.x*0.1+uT*uV.y);
}

float fadeAlpha(float d){
  float t=clamp(1.0-d,0.0,1.0);
  return t*t*(3.0-2.0*t);
}

void main(){
  vec2 frag=gl_FragCoord.xy/uR;
  vec2 p=frag-0.5;
  p.x*=uR.x/uR.y;
  p*=uS;

  float ms=uT*uMs*0.1;
  vec2 d=vec2(sin(ms),cos(ms))*0.1;
  float kt=uTw*0.01;
  float kd=1.0/uDe;

  vec2 e=vec2(0.05,0.);
  vec2 r=vec2(0.);
  for(int i=0;i<24;i++){
    if(i>=uIt)break;
    float a=h(p);
    float b=h(p+e.xy);
    float c=h(p+e.yx);
    vec2 q=vec2(b-a,c-a)*20.;
    p+=vec2(-q.y,q.x)*kt+q*kd+d;
    r=q;
  }

  float t=clamp(length(r)*0.5,0.0,1.0);
  vec3 col=mix(uColorLow,uColorHigh,t)*uB;

  vec2 ndc=vec2(frag.x,1.0-frag.y);
  float aspect=uR.x/uR.y;
  float dx=((ndc.x-uFadeShape.x)*aspect)/uFadeShape.z;
  float dy=(ndc.y-uFadeShape.y)/uFadeShape.w;
  float fa=fadeAlpha(sqrt(dx*dx+dy*dy));

  vec3 outColor=mix(uBgColor,col,fa);
  gl_FragColor=vec4(outColor,1.0);
}`;

function readBgColor(): number[] {
  // The body's computed background resolves the site's light/dark CSS variable.
  const channels = getComputedStyle(document.body).backgroundColor.match(
    /[\d.]+/g
  );
  return channels?.slice(0, 3).map((value) => Number(value) / 255) ?? [1, 1, 1];
}

export function ShaderFlow({
  scale = 6,
  brightness = 1,
  iterations = 14,
  flowSpeed = [0.1, 0.2],
}: ShaderFlowProps): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [unavailable, setUnavailable] = useState(false);
  const [speedX, speedY] = flowSpeed;

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || unavailable) return;
    let active = true;
    const fallback = () => {
      queueMicrotask(() => {
        if (active) setUnavailable(true);
      });
    };

    const renderer = createRenderer({
      alpha: false,
      dpr: Math.min(window.devicePixelRatio || 1, 1),
    });
    if (!renderer) {
      fallback();
      return () => {
        active = false;
      };
    }

    const { gl } = renderer;
    const scene = new Transform();
    let program: Program;
    try {
      program = new Program(gl, {
        vertex: VS,
        fragment: FS,
        uniforms: {
          uT: { value: 0 },
          uR: { value: [1, 1] },
          uV: { value: [speedX, speedY] },
          uS: { value: scale },
          uTw: { value: 50 },
          uDe: { value: 200 },
          uMs: { value: 2.5 },
          uB: { value: brightness },
          uIt: { value: iterations },
          uColorLow: { value: [0.18, 0.2, 0.3] },
          uColorHigh: { value: [0.55, 0.38, 0.32] },
          uBgColor: { value: readBgColor() },
          uFadeShape: { value: [0.5, 0, 1.4, 0.6] },
        },
      });
      if (!program.uniformLocations)
        throw new Error("ShaderFlow program failed to link.");
      new Mesh(gl, { geometry: new Triangle(gl), program }).setParent(scene);
      gl.canvas.style.display = "block";
      el.appendChild(gl.canvas);
    } catch {
      releaseRenderer(renderer);
      fallback();
      return () => {
        active = false;
      };
    }

    let raf = 0;
    let onScreen = false;
    let previous: number | null = null;
    const root = document.documentElement;
    const resize = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight);
      program.uniforms.uR.value = [
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
      ];
    });
    resize.observe(el);

    const tick = (now: number) => {
      if (!active) return;
      if (root.dataset.themeDriver !== "transform") {
        program.uniforms.uT.value +=
          previous === null ? 0 : (now - previous) / 1000;
        renderer.render({ scene });
      }
      previous = now;
      raf = requestAnimationFrame(tick);
    };
    const updatePlayback = () => {
      if (active && onScreen && !document.hidden) {
        if (!raf) raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
        previous = null;
      }
    };
    const visibility = new IntersectionObserver(
      (entries) => {
        onScreen = entries.at(-1)?.isIntersecting ?? false;
        updatePlayback();
      },
      { rootMargin: "100px" }
    );
    visibility.observe(el);

    const theme = new MutationObserver(() => {
      program.uniforms.uBgColor.value = readBgColor();
      if (
        onScreen &&
        !document.hidden &&
        root.dataset.themeDriver === "transform"
      ) {
        renderer.render({ scene });
      }
    });
    theme.observe(root, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    document.addEventListener("visibilitychange", updatePlayback);
    gl.canvas.addEventListener("webglcontextlost", fallback);

    return () => {
      active = false;
      cancelAnimationFrame(raf);
      resize.disconnect();
      visibility.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", updatePlayback);
      gl.canvas.removeEventListener("webglcontextlost", fallback);
      releaseRenderer(renderer);
    };
  }, [reduced, unavailable, brightness, iterations, scale, speedX, speedY]);

  const fallback = reduced || unavailable;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-webgl-fallback={fallback ? "" : undefined}
      className="absolute inset-0 h-full w-full grayscale"
      style={
        fallback
          ? {
              background:
                "radial-gradient(ellipse 90% 70% at 50% 0%, color-mix(in srgb, var(--brand) 16%, transparent), transparent 68%)",
            }
          : undefined
      }
    />
  );
}
