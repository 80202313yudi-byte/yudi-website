import type { ReactNode } from "react";

import { ContactCtas } from "@/components/contact/contact-ctas";
import GradualBlur from "@/components/ui/gradual-blur";
import { FadeIn, ScaleUnblur } from "@/components/ui/motion-primitives";
import { TypewriterRotatingText } from "@/components/ui/typewriter-rotating-text";
import { PortraitMorph } from "./portrait-morph";

const PORTRAIT_SRC = "/fishdi-portrait-default-v9.webp";
const PORTRAIT_HOVER_SRC = "/fishdi-portrait-wave-v9.webp";
const POSITIONING_KEYWORDS = [
  "内容封面包装",
  "AI 视觉系统",
  "品牌识别设计",
  "作品页面设计",
];

export function Hero(): ReactNode {
  return (
    <section className="relative w-full overflow-hidden">
      <div className="mx-auto w-full max-w-275 px-6 pt-44 pb-12 sm:px-10 sm:pt-56 sm:pb-20">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-8">
          <FadeIn className="flex flex-col gap-4">
            <p className="text-[20px] leading-tight font-medium text-foreground">
              你好
              <span aria-hidden="true" className="mx-0.5">
                👋
              </span>
              ，我是于迪
            </p>

            <div className="flex flex-wrap items-baseline gap-2 text-[15px] leading-none text-foreground/65">
              <span>聚焦</span>
              <TypewriterRotatingText
                texts={POSITIONING_KEYWORDS}
                className="font-medium text-brand-strong"
                cursorClassName="text-brand-strong"
              />
            </div>

            <h1 className="text-[2.75rem] leading-[3.125rem] font-medium text-foreground max-[21rem]:text-[2.5rem] max-[21rem]:leading-[2.875rem] md:text-[2.5rem] md:leading-[2.875rem] lg:text-[3.65rem] lg:leading-[4.0625rem]">
              <span className="block whitespace-nowrap">
                <span className="text-brand-strong">AI 视觉</span>设计
              </span>
              <span className="block whitespace-nowrap">品牌内容设计</span>
            </h1>

            <p className="max-w-[22em] text-[18px] leading-[29px] text-balance text-foreground/65 lg:text-[22px] lg:leading-[34px]">
              <span className="whitespace-nowrap">把角色设定、</span>
              <span className="whitespace-nowrap">品牌信息和内容创意，</span>
              <span className="lg:block">
                <span className="whitespace-nowrap">整理成</span>
                <span className="whitespace-nowrap">可发布的图像、</span>
                <span className="whitespace-nowrap">页面与</span>
                <span className="whitespace-nowrap">封面系统。</span>
              </span>
            </p>

            <ContactCtas placement="hero" />

            <p className="text-sm leading-[22px] text-balance text-foreground/65">
              项目覆盖封面主视觉、<span className="whitespace-nowrap">页面设计、</span>
              <span className="whitespace-nowrap">品牌延展</span>与{" "}
              <span className="whitespace-nowrap">AI 图像探索。</span>
            </p>
          </FadeIn>

          <ScaleUnblur className="flex justify-stretch md:justify-end">
            <div className="relative aspect-square w-full md:max-w-105 overflow-hidden rounded-4xl border border-foreground/8 bg-background p-1.5 shadow-sm">
              <div className="relative h-full w-full overflow-hidden rounded-[1.6rem]">
                <PortraitMorph
                  srcA={PORTRAIT_SRC}
                  srcB={PORTRAIT_HOVER_SRC}
                  alt="FISHDI 个人视觉肖像"
                />
              </div>
            </div>
          </ScaleUnblur>
        </div>
      </div>
      <GradualBlur
        height="3rem"
        strength={1.2}
        layers={5}
        opacity={0.7}
        zIndex={10}
      />
    </section>
  );
}
