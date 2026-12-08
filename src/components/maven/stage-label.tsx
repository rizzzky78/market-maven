"use client";

import { FC, useRef } from "react";
import {
  DURATION,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from "@/lib/motion/gsap";
import { describeStage } from "./tool-call-card";

/**
 * Progress of the reply being generated: three dots pulsing in turn and the
 * readable stage, which scrambles into the next stage when it changes. Under
 * reduced motion the dots stay still and the text swaps instantly.
 */
export const StageLabel: FC<{ stage: string }> = ({ stage }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const label = describeStage(stage);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.to("[data-stage-dot]", {
        opacity: 1,
        scale: 1.25,
        duration: 0.4,
        ease: "maven.inOut",
        stagger: { each: 0.16, repeat: -1, yoyo: true },
      });
    },
    { scope: ref }
  );

  useGSAP(
    () => {
      const text = textRef.current;
      if (!text) return;
      if (prefersReducedMotion()) {
        text.textContent = label;
        return;
      }
      gsap.to(text, {
        duration: DURATION.slow,
        ease: "none",
        scrambleText: { text: label, chars: "lowerCase", speed: 0.8 },
      });
    },
    { scope: ref, dependencies: [label] }
  );

  return (
    <p
      ref={ref}
      className="mb-2 flex items-center gap-2 px-1 text-xs text-muted-foreground"
      data-testid="stage-label"
    >
      <span className="flex items-center gap-1" aria-hidden>
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            data-stage-dot
            className="size-1.5 rounded-full bg-brand opacity-40"
          />
        ))}
      </span>
      <span ref={textRef} aria-hidden className="tabular-nums" />
      <span className="sr-only" aria-live="polite">
        {label}
      </span>
    </p>
  );
};
