"use client";

import { ArrowRight } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import type { ReactNode } from "react";

import { useReducedMotion } from "@/lib/motion";
import { ContactButton } from "./contact-button";

const transition = {
  layout: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

export function ContactCtas({
  placement,
}: {
  placement: "hero" | "card";
}): ReactNode {
  const animate = !useReducedMotion();
  const hero = placement === "hero";
  const row = hero
    ? "flex-wrap gap-3"
    : "justify-center gap-2 sm:flex-wrap sm:justify-start sm:gap-3";
  const link = hero
    ? "gap-2 px-2.5 shadow-2xl min-[23rem]:px-5"
    : "gap-1 px-1 shadow-md/2 @min-[15.5rem]/contact:gap-2 @min-[16.5rem]/contact:px-2.5 @min-[19rem]/contact:px-5";

  return (
    <LayoutGroup>
      <motion.div
        layout={animate}
        transition={transition}
        className={`@container/contact mt-2 flex items-center ${row}`}
      >
        <ContactButton />
        <motion.div layout={animate} transition={transition}>
          <Link
            href="/projects"
            className={`focus-ring group border-foreground/5 bg-background text-foreground hover:border-brand-line hover:bg-brand-soft hover:text-brand-strong inline-flex cursor-pointer items-center rounded-xl border py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${link}`}
          >
            查看全部作品
            <ArrowRight
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </motion.div>
      </motion.div>
    </LayoutGroup>
  );
}
