"use client";

import {
  Gamepad,
  Headphones,
  Laptop,
  Laptop2,
  type LucideIcon,
  RectangleHorizontal,
  Smartphone,
} from "lucide-react";
import { FC, useCallback, useRef } from "react";
import {
  DURATION,
  gsap,
  prefersReducedMotion,
  STAGGER,
  useGSAP,
} from "@/lib/motion/gsap";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import { useMavenStateController } from "../hooks/maven-state-controller";

/**
 * Suggestions of the empty chat. `label` is a phrase of `query`, so the
 * visible label stays inside the accessible name (the query sent on click).
 */
const SUGGESTIONS: { query: string; label: string; icon: LucideIcon }[] = [
  {
    query: "Find the Samsung Galaxy S24 Ultra",
    label: "Galaxy S24 Ultra",
    icon: Smartphone,
  },
  {
    query: "Recommend a gaming laptop for my budget",
    label: "Gaming laptop",
    icon: Laptop2,
  },
  {
    query: "Is the Lenovo Yoga right for me?",
    label: "Lenovo Yoga",
    icon: Laptop,
  },
  {
    query: "Suggest a handheld console for gaming on the go",
    label: "Handheld console",
    icon: Gamepad,
  },
  {
    query: "Help me pick a graphics card for my PC",
    label: "Graphics card",
    icon: RectangleHorizontal,
  },
  {
    query: "Find dBE headphones",
    label: "dBE headphones",
    icon: Headphones,
  },
];

/**
 * One wrapping row of ghost suggestion buttons (icon and label) under the
 * empty-chat composer. A button sends its query.
 */
export const QuickActionButton: FC = () => {
  const { submit } = useMavenChat();
  const { isGenerating } = useAppState();
  const { flush } = useMavenStateController();
  const listRef = useRef<HTMLUListElement>(null);

  /** Buttons rise in once, 40ms apart, when the empty chat appears. */
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(":scope > li", {
        opacity: 0,
        y: 6,
        duration: DURATION.base,
        ease: "maven.out",
        stagger: STAGGER.each,
        willChange: "transform, opacity",
        clearProps: "transform,opacity,willChange",
      });
    },
    { scope: listRef }
  );

  const actionSubmit = useCallback(
    async (query: string) => {
      if (isGenerating) return;

      flush();
      await submit({ textInput: query });
    },
    [flush, isGenerating, submit]
  );

  return (
    <ul
      ref={listRef}
      className="mt-4 flex flex-wrap gap-1 md:mt-5"
      aria-label="Suggested questions"
      data-testid="quick-actions"
    >
      {SUGGESTIONS.map(({ query, label, icon: Icon }) => (
        <li key={query}>
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void actionSubmit(query)}
            aria-label={query}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors duration-100 hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:bg-foreground/10 disabled:pointer-events-none disabled:opacity-50 pointer-coarse:h-11"
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            {label}
          </button>
        </li>
      ))}
    </ul>
  );
};
