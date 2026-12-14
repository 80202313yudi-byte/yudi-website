import { ContactCard } from "@/components/contact/contact-card";
import { Projects } from "@/components/projects/projects";
import { FadeIn } from "@/components/ui/motion-primitives";
import { createMetadata } from "@/lib/metadata";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = createMetadata({
  title: "作品",
  description: "FISHDI 的品牌视觉、AI 视觉、画册、UI 和内容创作项目。",
  path: "/projects",
});

export default function ProjectsPage(): ReactNode {
  return (
    <main id="main-content" tabIndex={-1} className="outline-none flex flex-1 flex-col">
      <section className="mx-auto w-full max-w-275 px-6 pt-44 pb-16 sm:px-10 sm:pt-56 sm:pb-20">
        <FadeIn className="flex flex-col items-center gap-5 text-center">
          <h1 className="font-cjk-title text-foreground text-[2.75rem] leading-[1.08] font-medium md:text-[3.25rem] lg:text-[3.75rem]">
            全部作品
          </h1>
          <p className="text-foreground/65 max-w-[21em] text-[18px] leading-[29px] text-balance sm:text-[22px] sm:leading-[34px]">
            <span className="whitespace-nowrap">品牌视觉、AI 图像、</span>
            <span className="whitespace-nowrap">画册、界面和内容包装，</span>
            <span className="block">是我持续整理的创作方向。</span>
          </p>
        </FadeIn>
      </section>
      <Projects source="projects" />
      <ContactCard />
      <div className="h-12 sm:h-16" />
    </main>
  );
}
