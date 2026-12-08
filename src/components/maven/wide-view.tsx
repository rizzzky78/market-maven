import { FC, ReactNode } from "react";

/**
 * Rich tool views (product search, comparison, insight, recommendations).
 * Inside the conversation grid they break out of the 48rem reading column to
 * 64rem from `lg` up.
 */
export const WIDE_VIEWS = new Set([
  "ProductSearch",
  "StreamProductSearch",
  "InsightProductCard",
  "InsightProductCardSkeleton",
  "ProductDetails",
  "StreamProductDetails",
  "ProductDetailsInsight",
  "StreamProductDetailsInsight",
  "ProductComparison",
  "StreamProductComparison",
  "RecommendationAction",
  "StreamRecommendationAction",
  "RecommendationSkeleton",
]);

/** Breakout wrapper of one wide view; see `conversationGridClass`. */
export const WideView: FC<{ children: ReactNode }> = ({ children }) => (
  <div data-wide className="w-full min-w-0 max-w-5xl justify-self-center">
    {children}
  </div>
);

/**
 * The conversation grid: a centered 48rem column for every child, and the
 * full row (capped by `WideView` at 64rem) for `data-wide` children on lg+.
 */
export const conversationGridClass =
  "grid grid-cols-[1fr_min(48rem,100%)_1fr] gap-y-6 [&>*]:col-start-2 [&>*]:min-w-0 lg:[&>[data-wide]]:col-span-full";
