"use client";

import { Check, CircleAlert, Copy, Mail } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

import { CONTACT_EMAIL } from "@/lib/config";
import { useReducedMotion } from "@/lib/motion";

const EASE = [0.22, 1, 0.36, 1] as const;

async function copyEmail(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(CONTACT_EMAIL);
    return true;
  } catch {
    // Older browsers and insecure contexts may only support selection-based copy.
    const previous = document.activeElement;
    const field = document.createElement("textarea");
    field.value = CONTACT_EMAIL;
    field.readOnly = true;
    field.style.cssText = "position:fixed;top:0;opacity:0;pointer-events:none";
    document.body.appendChild(field);
    try {
      field.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
      if (previous instanceof HTMLElement)
        previous.focus({ preventScroll: true });
    }
  }
}

export function ContactButton(): ReactNode {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ copied: boolean } | null>(null);
  const feedback = result ? (result.copied ? "邮箱已复制" : "复制失败") : "";
  const StatusIcon = result?.copied ? Check : CircleAlert;
  const Icon = result ? StatusIcon : open ? Copy : Mail;
  const label =
    result && !result.copied ? feedback : open ? CONTACT_EMAIL : "联系我";

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), 1600);
    return () => window.clearTimeout(timer);
  }, [result]);

  async function handleCopy() {
    setResult({ copied: await copyEmail() });
  }

  return (
    <>
      <motion.button
        type="button"
        layout={!reduced}
        onClick={handleCopy}
        onHoverStart={() => setOpen(true)}
        onHoverEnd={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={feedback || (open ? `复制 ${CONTACT_EMAIL}` : "复制邮箱")}
        transition={{ layout: { duration: 0.55, ease: EASE } }}
        style={{ borderRadius: 12 }}
        className="focus-ring bg-foreground text-background relative hidden h-11 cursor-pointer items-center justify-center px-5 text-sm font-medium sm:@min-[27rem]/contact:pointer-fine:inline-flex"
      >
        <motion.span
          layout={reduced ? false : "position"}
          className="relative inline-flex items-center"
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={label}
              layout={reduced ? false : "position"}
              initial={{ opacity: 0, filter: "blur(8px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(8px)" }}
              transition={{ duration: reduced ? 0 : 0.35, ease: EASE }}
              className="inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
                <AnimatePresence initial={false} mode="wait">
                  <motion.span
                    key={feedback}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ duration: reduced ? 0 : 0.2, ease: EASE }}
                    className="inline-flex"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className="tabular-nums">{label}</span>
            </motion.span>
          </AnimatePresence>
        </motion.span>
      </motion.button>

      <button
        type="button"
        onClick={handleCopy}
        aria-label={feedback || "复制邮箱"}
        className="focus-ring bg-foreground text-background inline-flex h-11 min-w-28 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl px-2 text-sm font-medium whitespace-nowrap min-[23rem]:min-w-30 min-[25rem]:min-w-[8.5rem] min-[25rem]:px-5 sm:@min-[27rem]/contact:pointer-fine:hidden"
      >
        {result ? (
          <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        {feedback || "联系我"}
      </button>
      <span className="sr-only" role="status">
        {feedback}
      </span>
    </>
  );
}
