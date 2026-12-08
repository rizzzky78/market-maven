"use client";

import { FC, useEffect, useRef, useState } from "react";
import { useIsLive, useStaggerIn } from "@/lib/motion/live-motion";
import { ProductCard } from "@/components/maven/product-card";
import { ChevronUp, Info, Search, SearchCheck } from "lucide-react";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  SearchProductResult,
  TokopediaSearchResult,
} from "@/lib/types/product";
import { Lens } from "@/components/maven/lens";
import { ProductCardSkeleton } from "@/components/maven/product-card-skeleton";
import { ExtendedToolResult } from "@/lib/types/ai";
import { ShareButton } from "@/components/maven/share-button";
import Image from "next/image";

/** Live results show skeletons this long before the cards stagger in. */
const ANIMATION_CONSTANTS = {
  DELAY_MS: 1000,
  SKELETON_COUNT: 3,
} as const;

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
  const [hovering, setHovering] = useState(false);
  const [open, setOpen] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);

  const {
    data: { object },
  } = content;

  const showProducts = isContentReady && isFinished;
  useStaggerIn(gridRef, {
    selector: ":scope > [data-product]",
    count: showProducts && open ? object.products.length : 0,
    channel: "products",
  });

  useEffect(() => {
    if (!live) return;
    const timer = setTimeout(
      () => setIsContentReady(true),
      ANIMATION_CONSTANTS.DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [live]);

  const renderSkeletons = () =>
    Array.from({ length: ANIMATION_CONSTANTS.SKELETON_COUNT }).map((_, idx) => (
      <div key={`skeleton-${idx}`}>
        <ProductCardSkeleton />
      </div>
    ));

  const renderProducts = () =>
    object.products.map((product, index) => (
      <div key={`product-${index}`} data-product>
        <ProductCard
          product={product}
          isFinished={isFinished}
          isSharedContent={isSharedContent}
        />
      </div>
    ));

  return (
    <div className="w-full mb-5">
      <div className="w-full rounded-2xl border px-3 py-3 md:px-4">
        <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Search className="size-3.5" />
          <p>
            Results from
            <Link
              href={"https://www.tokopedia.com/"}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 font-medium text-foreground underline-offset-2 hover:underline"
            >
              Tokopedia
            </Link>
          </p>
        </div>
        {object.screenshot && (
          <div className="my-1 pt-1">
            <div>
              <Lens
                hovering={hovering}
                setHovering={setHovering}
                zoomFactor={2}
                lensSize={270}
              >
                <Image
                  src={object.screenshot}
                  alt={content.args.query}
                  width={1400}
                  height={788}
                  quality={100}
                  placeholder={"blur"}
                  blurDataURL="/blured-placeholder.webp"
                />
              </Lens>
              <div className="w-fit p-1 mt-1 flex items-center justify-between">
                <div className="flex items-start">
                  <Info className="size-4 shrink-0 mr-1 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">
                    Maven is not affiliated with the relevant online
                    marketplace, the displayed results may not match the
                    user&apos;s intent.
                  </p>
                </div>
                <ShareButton
                  title={"Product Search"}
                  type={"product-search"}
                  callId={content.data.callId}
                  disabled={isSharedContent}
                />
              </div>
            </div>
          </div>
        )}
        <Separator className="mb-2" />
        <div className="items-center py-1 pl-1">
          <div className="flex justify-between">
            <div className="flex items-center space-x-2">
              <SearchCheck className="size-4 shrink-0" />
              <h3 className="text-sm line-clamp-1 text-muted-foreground">
                Results for
                <span className="ml-1 font-medium text-foreground">{content.args.query}</span>
              </h3>
            </div>
            <div>
              <Button
                variant={"ghost"}
                size={"icon"}
                onClick={() => setOpen((prev) => !prev)}
                className="size-8 rounded-full"
                aria-label={open ? "Collapse results" : "Expand results"}
                aria-expanded={open}
              >
                <ChevronUp className={`size-4 shrink-0 transition-all ${
                    open ? "" : "rotate-180"
                  }`}
                />
              </Button>
            </div>
          </div>
        </div>
        {open && (
          <div className="mt-2">
            <div
              ref={gridRef}
              className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3"
            >
              {showProducts ? renderProducts() : renderSkeletons()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
