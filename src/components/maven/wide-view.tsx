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

/**
 * Breakout wrapper of one wide view: a direct grid child spans the full row
 * (see `conversationGridClass`); inside an assistant turn see `turnColumnClass`.
 */
export const WideView: FC<{ children: ReactNode }> = ({ children }) => (
  <div data-wide className="w-full min-w-0 max-w-5xl justify-self-center">
    {children}
  </div>
);

/**
 * The conversation grid: a centered 48rem column for every child, and the
 * full row (capped by `WideView` at 64rem) for `data-wide` children on lg+.
 * It is an inline-size container that publishes the reading column
 * (`--col`) and wide view (`--wide`) widths for views nested in a turn.
 */
export const conversationGridClass =
  "@container grid grid-cols-[1fr_min(48rem,100%)_1fr] gap-y-6 [--col:min(48rem,100cqw)] [--wide:min(64rem,100cqw)] [&>*]:col-start-2 [&>*]:min-w-0 lg:[&>[data-wide]]:col-span-full";

/**
 * Content column of an assistant turn. Every block aligns with the prose;
 * once the conversation is at least 60rem wide, wide views break out,
 * centered on the reading column, up to 64rem. A wide view that opens the
 * turn stays in the column so it never covers the avatar.
 */
export const turnColumnClass =
  "flex min-w-0 flex-col gap-3 @min-[60rem]:[&>[data-wide]]:w-(--wide) @min-[60rem]:[&>[data-wide]]:max-w-none @min-[60rem]:[&>[data-wide]]:self-start @min-[60rem]:[&>[data-wide]]:ml-[calc((var(--col)_-_var(--wide))/2_-_2.75rem)] [&>[data-wide]:first-child]:ml-0 [&>[data-wide]:first-child]:w-full";
