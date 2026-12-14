"use client";

import { type CSSProperties, type ReactNode } from "react";

import { useMediaQuery, useReducedMotion } from "@/lib/motion";

type GradualBlurProps = {
  height: string;
  strength: number;
  layers: 4 | 5;
  opacity: number;
  zIndex: number;
};

function mask(index: number, total: number) {
  const step = 100 / total;
  const stops = [
    `transparent ${step * (index - 1)}%`,
    `black ${step * index}%`,
  ];
  if (index + 1 <= total) stops.push(`black ${step * (index + 1)}%`);
  if (index + 2 <= total) stops.push(`transparent ${step * (index + 2)}%`);
  return `linear-gradient(to bottom, ${stops.join(", ")})`;
}

export default function GradualBlur({
  height,
  strength,
  layers,
  opacity,
  zIndex,
}: GradualBlurProps): ReactNode {
  const reduced = useReducedMotion();
  const coarse = useMediaQuery(
    "(max-width: 767px), (hover: none), (pointer: coarse)"
  );
  const count = reduced ? 0 : coarse ? 4 : layers;
  const intensity = coarse ? strength * 0.62 : strength;
  const alpha = coarse ? opacity * 0.72 : opacity;

  return (
    <div aria-hidden="true" className="gradual-blur" style={{ height, zIndex }}>
      {Array.from({ length: count }, (_, i) => {
        const t = (i + 1) / count;
        const progress = t * t * (3 - 2 * t);
        const radius = ((progress * count + 1) * intensity) / 16;
        const style = {
          opacity: alpha,
          "--gb-blur": `${radius.toFixed(3)}rem`,
          "--gb-mask": mask(i + 1, count),
        } as CSSProperties;
        return <div key={i} className="gradual-blur-layer" style={style} />;
      })}
      <div
        className="gradual-blur-fallback"
        style={{ opacity: reduced ? opacity * 0.28 : alpha * 0.46 }}
      />
    </div>
  );
}
