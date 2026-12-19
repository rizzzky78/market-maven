"use client";

import { FC, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronUp, Images, Search } from "lucide-react";
import { DeepPartial } from "ai";
import { useIsLive, useStaggerIn } from "@/lib/motion/live-motion";
import { ProductCard } from "@/components/maven/product-card";
import { ProductCardSkeleton } from "@/components/maven/product-card-skeleton";
import { Lens } from "@/components/maven/lens";
import { ShareButton } from "@/components/maven/share-button";
import {
  iconButtonClass,
  SourceLink,
  Tile,
  TileLabel,
  ToolFootnote,
  ToolHeader,
} from "@/components/maven/tool-tile";
import { Button } from "@/components/ui/button";
import {
  Product,
  SearchProductResult,
  TokopediaSearchResult,
} from "@/lib/types/product";
import { ExtendedToolResult } from "@/lib/types/ai";
import { cn } from "@/lib/utils";

/** Live results show skeletons this long before the tiles stagger in. */
const REVEAL_DELAY_MS = 1000;
const SKELETON_COUNT = 5;

/** 1 column at base, 2 from `sm`, 4 on `lg`; the top match is the feature tile. */
const gridClass = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4";

interface ProductSearchViewProps {
  query: string;
  screenshot?: string;
  callId: string;
  /** Products to show; `null` shows placeholder tiles. */
  products: DeepPartial<Product[]> | null;
  isFinished?: boolean;
  shareDisabled?: boolean;
  isSharedContent?: boolean;
}

/**
 * Product search results as a grid of product cards: the top match is the
 * one feature card, the other results are standard cards, and the
 * marketplace snapshot follows in its own card. Shared by the streaming and the final view.
 */
export const ProductSearchView: FC<ProductSearchViewProps> = ({
  query,
  screenshot,
  callId,
  products,
  isFinished,
  shareDisabled,
  isSharedContent,
}) => {
  const [open, setOpen] = useState(true);
  const [hovering, setHovering] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const items = Array.isArray(products) ? products : [];

  useStaggerIn(gridRef, {
    selector: ":scope > [data-product]",
    count: open && products ? items.length : 0,
    channel: "products",
  });

  return (
    <section className="flex w-full flex-col gap-3" aria-label="Product search results">
      <ToolHeader
        icon={Search}
        label={
          <>
            Product search on{" "}
            <SourceLink href="https://www.tokopedia.com/">Tokopedia</SourceLink>
          </>
        }
        title={query}
        actions={
          <>
            <ShareButton
              title="Product Search"
              type="product-search"
              callId={callId}
              disabled={shareDisabled}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpen((prev) => !prev)}
              className={iconButtonClass}
              aria-label={open ? "Collapse results" : "Expand results"}
              aria-expanded={open}
            >
              <ChevronUp
                className={cn(
                  "transition-transform duration-200 motion-reduce:transition-none",
                  !open && "rotate-180"
                )}
                aria-hidden
              />
            </Button>
          </>
        }
      />

      {open && (
        <div ref={gridRef} className={gridClass}>
          {products
            ? items.map((product, index) => (
                <ProductCard
                  key={`product-${index}`}
                  product={product as Partial<Product>}
                  feature={index === 0}
                  isFinished={isFinished}
                  isSharedContent={isSharedContent}
                />
              ))
            : Array.from({ length: SKELETON_COUNT }, (_, index) => (
                <ProductCardSkeleton key={index} feature={index === 0} />
              ))}
        </div>
      )}

      {open && screenshot && (
        <Tile className="flex flex-col gap-3">
          <TileLabel icon={Images}>Marketplace snapshot</TileLabel>
          <div className="overflow-hidden rounded-xl">
            <Lens
              hovering={hovering}
              setHovering={setHovering}
              zoomFactor={2}
              lensSize={270}
            >
              <Image
                src={screenshot}
                alt={`Tokopedia results page for ${query}`}
                width={1400}
                height={788}
                quality={100}
                placeholder="blur"
                blurDataURL="/blured-placeholder.webp"
                className="h-auto w-full"
              />
            </Lens>
          </div>
        </Tile>
      )}

      <ToolFootnote>
        Maven is not affiliated with the marketplace, and results may not match
        what you meant.
      </ToolFootnote>
    </section>
  );
};

interface ProductsProps {
  content: ExtendedToolResult<
    { query: string },
    SearchProductResult<TokopediaSearchResult>
  >;
  isFinished?: boolean;
  isSharedContent?: boolean;
}

export const ProductSearch: FC<ProductsProps> = ({
  content,
  isFinished,
  isSharedContent,
}) => {
  const live = useIsLive();
  /** Restored and shared results render at once; only live ones wait. */
  const [isContentReady, setIsContentReady] = useState(!live);

  useEffect(() => {
    if (!live) return;
    const timer = setTimeout(() => setIsContentReady(true), REVEAL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [live]);

  const { object, callId } = content.data;

  return (
    <ProductSearchView
      query={content.args.query}
      screenshot={object.screenshot}
      callId={callId}
      products={isContentReady && isFinished ? object.products : null}
      isFinished={isFinished}
      shareDisabled={isSharedContent}
      isSharedContent={isSharedContent}
    />
  );
};
