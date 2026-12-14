import {
  ArrowRight,
  Bot,
  Compass,
  Layers,
  LineChart,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { FadeIn } from "@/components/ui/motion-primitives";
import { NoOrphanText } from "@/components/ui/no-orphan-text";
import { projects, type Project, type ProjectIcon } from "@/lib/projects";

export type ProjectsProps = {
  source: "home" | "projects";
};

export function Projects({ source }: ProjectsProps): ReactNode {
  const featured = source === "home";
  const items = featured ? projects.slice(0, 4) : projects;

  return (
    <section className="relative w-full">
      <div className="mx-auto w-full max-w-275 px-6 sm:px-10">
        {featured ? (
          <FadeIn className="pb-10 text-center sm:pb-14">
            <h2 className="font-cjk-title text-foreground text-[2.5rem] leading-[1.08] font-medium md:text-[3rem] lg:text-[3.5rem]">
              精选项目
            </h2>
          </FadeIn>
        ) : null}

        <div className="project-grid grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-7">
          {items.map((project, index) => (
            <ProjectCard
              key={project.slug}
              project={project}
              index={index}
              source={source}
            />
          ))}
        </div>

        {featured ? (
          <div className="mt-12 flex justify-center sm:mt-16">
            <Link
              href="/projects?scroll=top"
              scroll={false}
              className="focus-ring group border-foreground/8 bg-background text-foreground hover:border-brand-line hover:bg-brand-soft hover:text-brand-strong inline-flex cursor-pointer items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-medium transition-colors"
            >
              查看全部
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ProjectCard({
  project,
  index,
  source,
}: {
  project: Project;
  index: number;
  source: "home" | "projects";
}): ReactNode {
  const Icon = PROJECT_ICONS[project.icon];
  const projectId =
    source === "home"
      ? `featured-project-${project.slug}`
      : `all-project-${project.slug}`;

  return (
    <FadeIn delay={Math.min(index * 0.06, 0.3)} className="h-full">
      <Link
        id={projectId}
        href={`/projects/${project.slug}?from=${source}`}
        scroll={true}
        data-project-card={project.slug}
        className="project-card focus-ring border-foreground/8 bg-background flex h-full scroll-mt-32 cursor-pointer flex-col rounded-3xl border p-3 text-left no-underline sm:p-3.5"
        aria-label={`查看${project.category}项目详情`}
      >
        <header className="flex items-center gap-2.5 px-1 pt-2">
          <span className="border-brand-line bg-brand-soft inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border">
            <Icon
              className="text-brand-strong h-3.5 w-3.5"
              aria-hidden="true"
            />
          </span>
          <span className="text-brand-strong text-sm font-medium">
            {project.iconLabel}
          </span>
        </header>

        <div
          className="project-card__image ring-foreground/5 bg-foreground/5 relative mt-4 aspect-(--cover-ratio) w-full overflow-hidden rounded-2xl ring-1 md:aspect-[4/3]"
          style={{ "--cover-ratio": project.coverRatio } as CSSProperties}
        >
          <div className="project-card__image-inner">
            <Image
              src={project.cover}
              alt={project.coverAlt}
              fill
              unoptimized
              sizes="(min-width: 1024px) 540px, (min-width: 768px) 45vw, 100vw"
              className="object-contain"
              priority={index < 2}
            />
          </div>
        </div>

        <h3 className="text-foreground mt-4 px-1 text-[20px] leading-[27px] font-medium sm:text-[22px] sm:leading-[29px]">
          <NoOrphanText text={project.title} />
        </h3>
        <p className="text-foreground/65 mt-2.5 px-1 pb-5 text-[15px] leading-6 text-balance">
          <NoOrphanText text={project.description} tailLength={5} />
        </p>

        <p className="border-brand-line/60 text-foreground/65 mt-auto border-t px-1 pt-3 pb-2 text-[13px] leading-5">
          {project.category}，{project.year}
        </p>
      </Link>
    </FadeIn>
  );
}

const PROJECT_ICONS: Record<
  ProjectIcon,
  ComponentType<{ className?: string }>
> = {
  "brand-system": Sparkles,
  editorial: Compass,
  "ai-visual": LineChart,
  "ui-concept": Wand2,
  "motion-content": Layers,
  "personal-brand": Bot,
};
