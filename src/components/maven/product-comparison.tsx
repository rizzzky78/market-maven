"use client";

import { Columns2, Quote } from "lucide-react";
import { Fragment, useEffect, useState, type FC } from "react";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import type { ProductsComparisonProps } from "@/lib/types/props";
import { ShareButton } from "@/components/maven/share-button";
import { ProductComparisonSkeleton } from "@/components/maven/product-comparison-skeleton";
import { AttributeGrid } from "@/components/maven/dynamic-object-render";
import { Markdown } from "@/components/maven/markdown";
import {
  BreakdownTabs,
  innerTileClass,
  Tile,
  ToolFootnote,
  ToolHeader,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

interface ComparisonViewProps {
  compare: { title: string; callId: string }[];
  userIntent?: string | null;
  callId: string;
  comparison: Record<string, unknown> | undefined;
  /** Markdown table of the same comparison; absent while streaming. */
  markdownTable?: string;
  shareDisabled?: boolean;
}

/**
 * A comparison as result cards: a summary card with the compared products
 * and the user's intent, then one card per compared attribute. The table
 * reading sits in its own card and scrolls inside it. Shared by the streaming and
 * the final view.
 */
export const ComparisonView: FC<ComparisonViewProps> = ({
  compare,
  userIntent,
  callId,
  comparison,
  markdownTable,
  shareDisabled,
}) => {
  const breakdown = <AttributeGrid data={comparison} channel="comparison" />;

  return (
    <section className="flex w-full flex-col gap-3" aria-label="Product comparison">
      <ToolHeader
        icon={Columns2}
        label="Compared by Maven"
        title="Product comparison"
        actions={
          <ShareButton
            title="Product Comparison"
            subtitle={compare.map((item) => item.title).join(" vs ")}
            type="products-comparison"
            callId={callId}
            disabled={shareDisabled}
          />
        }
      />

      <Tile className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          {compare.map((item, index) => (
            <Fragment key={item.callId}>
              {index > 0 && (
                <span className="self-center rounded-full bg-foreground/10 px-2.5 py-0.5 text-xs font-medium">
                  vs
                </span>
              )}
              <div className={cn(innerTileClass, "flex min-w-0 flex-col gap-1 sm:flex-1")}>
                <span className="text-xs text-muted-foreground">
                  Product {index + 1}
                </span>
                <p className="line-clamp-2 text-base font-semibold tracking-tight md:text-lg">
                  {item.title}
                </p>
              </div>
            </Fragment>
          ))}
        </div>
        {userIntent && (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Quote className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="line-clamp-3">{userIntent}</span>
          </p>
        )}
      </Tile>

      {markdownTable ? (
        <BreakdownTabs
          breakdown={breakdown}
          altLabel="Table"
          alt={<Markdown className="selection:bg-brand/20">{markdownTable}</Markdown>}
        />
      ) : (
        breakdown
      )}

      <ToolFootnote>
        Maven can make mistakes and is not affiliated with the marketplace.
        Check important details before you buy.
      </ToolFootnote>
    </section>
  );
};

export const ProductComparison: FC<ProductsComparisonProps> = ({
  content,
  isSharedContent,
}) => {
  const {
    args: { compare },
    data: {
      callId,
      object: { userIntent, comparison, markdownTable },
    },
  } = content;

  const { isGenerating } = useAppState();
  /** Radix tab ids differ between server and client render; mount first. */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <ProductComparisonSkeleton />;

  return (
    <ComparisonView
      compare={compare}
      userIntent={userIntent}
      callId={callId}
      comparison={comparison}
      markdownTable={markdownTable}
      shareDisabled={isSharedContent || isGenerating}
    />
  );
};
