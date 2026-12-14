import { Mail } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import { ContactCtas } from "./contact-ctas";
import { FadeIn } from "@/components/ui/motion-primitives";
import { CONTACT_EMAIL } from "@/lib/config";
import { ShaderFlow } from "../shaders/shader-flow";

const CARD_FADE_MASK =
  "radial-gradient(ellipse 90% 110% at 50% 50%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 40%, rgba(0,0,0,0.7) 70%, rgba(0,0,0,0.4) 90%, rgba(0,0,0,0.15) 100%)";

export function ContactCard(): ReactNode {
  return (
    <section className="mx-auto my-12 w-full max-w-275 px-6 sm:my-20 sm:px-10">
      <FadeIn>
        <div className="border-foreground/8 bg-background relative w-full overflow-hidden rounded-4xl border p-1.5 shadow-sm">
          <div className="relative w-full overflow-hidden rounded-[1.6rem]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-25"
              style={{
                WebkitMaskImage: CARD_FADE_MASK,
                maskImage: CARD_FADE_MASK,
              }}
            >
              <ShaderFlow scale={3} brightness={3} />
            </div>

            <div className="relative grid grid-cols-1 gap-8 px-3 py-6 min-[23rem]:px-5 min-[25rem]:px-6 sm:gap-10 sm:p-7 md:grid-cols-[1.2fr_1fr] md:items-stretch md:gap-6 md:p-6">
              <div className="flex flex-col gap-5">
                <h2 className="font-cjk-title text-foreground text-[1.875rem] leading-[1.12] font-medium min-[23rem]:text-[2.25rem] sm:text-[2.75rem] sm:leading-[1.08] lg:text-[3.25rem]">
                  <span className="block whitespace-nowrap">一起</span>
                  <span className="block whitespace-nowrap">把想法做出来。</span>
                </h2>
                <p className="text-foreground/70 mb-1 max-w-[19em] text-[18px] leading-[29px] text-balance sm:text-[22px] sm:leading-[34px]">
                  <span className="whitespace-nowrap">欢迎聊聊品牌视觉、</span>
                  <span className="text-brand-strong whitespace-nowrap">AI 内容</span>、
                  <span className="whitespace-nowrap">产品页面</span>
                  <span className="whitespace-nowrap">或任何</span>
                  <span className="whitespace-nowrap">值得被看见的创意。</span>
                </p>
                <ContactCtas placement="card" />
              </div>

              <div className="border-foreground/8 bg-background flex flex-col items-center justify-center gap-6 rounded-[1.1rem] border p-6 sm:p-8">
                <div className="flex items-center gap-3 opacity-75">
                  <SocialIcon
                    href={`mailto:${CONTACT_EMAIL}`}
                    label="电子邮件"
                    lucideIcon={Mail}
                  />
                  <SocialIcon
                    href="https://www.linkedin.com"
                    label="LinkedIn"
                    imageSrc="/linkedin.svg"
                  />
                  <SocialIcon
                    href="https://x.com"
                    label="X"
                    imageSrc="/x.svg"
                  />
                </div>
                <div className="flex flex-col items-center gap-1 text-center">
                  <p className="text-foreground/75 text-[13px] leading-5">
                    2026 &copy; FISHDI
                  </p>
                  <p className="text-foreground/65 text-center text-[13px] leading-5 text-balance">
                    AI Visual Designer & Content Creator
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}

function SocialIcon({
  href,
  label,
  lucideIcon: LucideIcon,
  imageSrc,
}: {
  href: string;
  label: string;
  lucideIcon?: React.ComponentType<{
    className?: string;
    strokeWidth?: number;
  }>;
  imageSrc?: string;
}): ReactNode {
  const isExternal = href.startsWith("http");
  const className =
    "focus-ring border-foreground/8 bg-background text-foreground/70 hover:border-brand-line hover:bg-brand-soft hover:text-brand-strong inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors";
  const icon = LucideIcon ? (
    <LucideIcon className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
  ) : imageSrc ? (
    <Image
      src={imageSrc}
      alt=""
      width={14}
      height={14}
      aria-hidden="true"
      className="size-[14px] object-contain dark:invert"
    />
  ) : null;

  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      className={className}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
    >
      {icon}
    </a>
  );
}
