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
 * Suggestions of the empty chat. `title` is a phrase of `query`, so the
 * visible label stays inside the accessible name (the query sent on click).
 */
const SUGGESTIONS: {
  query: string;
  title: string;
  context: string;
  category: string;
  icon: LucideIcon;
}[] = [
  {
    query: "Find the Samsung Galaxy S24 Ultra",
    title: "Samsung Galaxy S24 Ultra",
    context: "Prices and stores for the flagship",
    category: "Search",
    icon: Smartphone,
  },
  {
    query: "Recommend a laptop for gaming",
    title: "Laptop for gaming",
    context: "Picks matched to your budget",
    category: "Recommend",
    icon: Laptop2,
  },
  {
    query: "Is the Lenovo Yoga right for me?",
    title: "Lenovo Yoga",
    context: "Check it fits the way you work",
    category: "Decide",
    icon: Laptop,
  },
  {
    query: "Suggest a handheld gaming console",
    title: "Handheld gaming console",
    context: "Options for playing on the go",
    category: "Recommend",
    icon: Gamepad,
  },
  {
    query: "Help me pick a graphics card for my PC",
    title: "Graphics card",
    context: "A GPU that suits your build",
    category: "Guide",
    icon: RectangleHorizontal,
  },
  {
    query: "Find dBE headphones",
    title: "dBE headphones",
    context: "Models and current listings",
    category: "Search",
    icon: Headphones,
  },
];

/**
 * Bento grid of suggestion tiles under the empty-chat composer: 4 tiles in
 * 2 columns on mobile, all 6 in 3 columns from `sm`. A tile sends its query.
 */
export const QuickActionButton: FC = () => {
  const { submit } = useMavenChat();
  const { isGenerating } = useAppState();
  const { flush } = useMavenStateController();
  const listRef = useRef<HTMLUListElement>(null);

  /** Tiles rise in once, 40ms apart, when the empty chat appears. */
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
      className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:mt-8"
      aria-label="Suggested questions"
      data-testid="quick-actions"
    >
      {SUGGESTIONS.map(({ query, title, context, category, icon: Icon }, index) => (
        <li key={query} className={index >= 4 ? "max-sm:hidden" : undefined}>
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void actionSubmit(query)}
            aria-label={query}
            className="flex h-full min-h-11 w-full cursor-pointer flex-col gap-3 rounded-lg border bg-card p-3 text-left transition-colors duration-100 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none active:bg-accent disabled:pointer-events-none disabled:opacity-50 sm:p-4"
          >
            <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <Icon className="size-4 shrink-0" aria-hidden />
              {category}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-pretty text-card-foreground">
                {title}
              </span>
              <span className="text-xs text-pretty text-muted-foreground">
                {context}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
};
