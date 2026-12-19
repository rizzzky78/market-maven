/* eslint-disable @next/next/no-img-element */
"use client";

import { FC, useEffect, useRef, useState } from "react";
import { ArrowUpRight, MapPin, Search, ShieldCheck, Star, Store } from "lucide-react";
import { LanguageModelUsage } from "ai";
import { useStaggerIn } from "@/lib/motion/live-motion";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/maven/share-button";
import { InsightProductCardSkeleton } from "@/components/maven/insight-product-card-skeleton";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { HoverCardUsage } from "@/components/maven/hover-card-usage";
import { ExtendedToolResult } from "@/lib/types/ai";
import { GlobalSearchResult, SearchProductResult } from "@/lib/types/product";
import {
  primaryActionClass,
  SourceLink,
  Tile,
  TileLabel,
  tileClass,
  ToolFootnote,
  ToolHeader,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

const carouselControlClass =
  "bg-surface-raised shadow-sm disabled:opacity-0 pointer-coarse:size-11";

/**
 * Product photos in a white well (product photos ship on white, so the well
 * stays white in every theme), with previous and next controls once there
 * is more than one photo.
 */
export const ProductImageCarousel: FC<{ images: string[]; title: string }> = ({
  images,
  title,
}) => (
  <Carousel className="w-full">
    <CarouselContent>
      {images.map((image, index) => (
        <CarouselItem key={index}>
          <div className="aspect-square overflow-hidden rounded-md bg-white">
            <img
              src={image || "/placeholder.svg"}
              alt={`${title}, photo ${index + 1} of ${images.length}`}
              className="size-full object-contain"
            />
          </div>
        </CarouselItem>
      ))}
    </CarouselContent>
    {images.length > 1 && (
      <>
        <CarouselPrevious className={cn("left-2", carouselControlClass)} />
        <CarouselNext className={cn("right-2", carouselControlClass)} />
      </>
    )}
  </Carousel>
);

export type InsightProductCardProps = {
  content: ExtendedToolResult<
    {
      query: string;
    },
    SearchProductResult<GlobalSearchResult>
  >;
  isSharedContent?: boolean;
  usage?: LanguageModelUsage;
};

/**
 * A global (Serper) search result: a hero tile with the photos, title,
 * estimated price and the primary ask action, then a tile of the stores
 * that sell it. The header carries the `callId` anchor that the details
 * view links back to.
 */
export const InsightProductCard: FC<InsightProductCardProps> = ({
  content,
  isSharedContent,
  usage,
}) => {
  const [mounted, setMounted] = useState(false);
  const { isGenerating } = useAppState();
  const { attach, detach, activeComparison } = useMavenStateController();

  const {
    args: { query },
    data: { callId, object },
  } = content;

  const handleAttach = () => {
    detach();
    attach({
      product: {
        purpose: "get-product-details",
        title: object.title ?? "error-no-title",
        callId,
        source: "global",
      },
    });
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  /** In a live reply the view's tiles rise in once, also across its stream and final view. */
  const enterRef = useRef<HTMLDivElement>(null);
  useStaggerIn(enterRef, {
    selector: ":scope > [data-tile]",
    count: mounted ? 2 : 0,
    channel: "insight",
  });

  if (!mounted) {
    return <InsightProductCardSkeleton />;
  }

  const isAskDisabled =
    isSharedContent ||
    isGenerating ||
    (activeComparison ? activeComparison.for.length > 0 : false);

  return (
    <section className="flex w-full flex-col gap-3" aria-label="Product search result">
      <ToolHeader
        id={callId}
        icon={Search}
        label={
          <>
            Product search on{" "}
            <SourceLink href="https://serper.dev/">Serper</SourceLink>
          </>
        }
        title={query}
        actions={
          <ShareButton
            title="Product Search"
            subtitle={object.title}
            type="product-search"
            callId={callId}
            disabled={isSharedContent}
          />
        }
      />

      <div ref={enterRef} className="flex flex-col gap-3">
        <section
          data-tile
          className={cn(tileClass, "flex flex-col gap-4 md:flex-row")}
        >
          <div className="min-w-0 md:w-2/5">
            <ProductImageCarousel images={object.images} title={object.title} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <p className="text-xs font-medium text-muted-foreground">Top match</p>
            <h4 className="line-clamp-3 text-lg font-semibold tracking-tight md:text-2xl">
              {object.title}
            </h4>
            <div>
              <p className="text-xs text-muted-foreground">Estimated price</p>
              <p className="text-2xl font-semibold tabular-nums tracking-tight">
                {object.estimatedPrice}
              </p>
            </div>
            <p className="text-[13px] text-muted-foreground">
              Sold by {object.availableStore.length}{" "}
              {object.availableStore.length === 1 ? "store" : "stores"} on{" "}
              <span className="capitalize text-foreground">{object.marketSource}</span>
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
              <Button
                className={cn(primaryActionClass, "h-9 px-5")}
                onClick={handleAttach}
                disabled={isAskDisabled}
              >
                Ask about this product
              </Button>
              {usage && (
                <span className="hidden md:inline-flex">
                  <HoverCardUsage usage={usage} />
                </span>
              )}
            </div>
          </div>
        </section>

        {object.availableStore.length > 0 && (
          <Tile data-tile className="flex flex-col gap-2">
            <TileLabel
              icon={Store}
              meta={<span className="tabular-nums">{object.availableStore.length}</span>}
            >
              Available stores
            </TileLabel>
            <ul className="-mx-2 flex flex-col">
              {object.availableStore.map((store, index) => (
                <li key={`${store.link}-${index}`}>
                  <a
                    href={store.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-h-11 items-center gap-3 rounded-md px-2 py-2 transition-colors duration-100 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <span className="truncate">{store.name}</span>
                        {store.isOfficial && (
                          <span className="flex shrink-0 items-center gap-0.5 text-xs text-success">
                            <ShieldCheck className="size-3.5" aria-hidden />
                            Official
                          </span>
                        )}
                      </p>
                      <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground tabular-nums">
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3" aria-hidden />
                          {store.location}
                        </span>
                        {store.rating && store.rating !== "-" && (
                          <span className="flex items-center gap-1">
                            <Star className="size-3 fill-warning text-warning" aria-hidden />
                            <span className="sr-only">Rating</span>
                            {store.rating}
                          </span>
                        )}
                        {store.sold && store.sold !== "-" && <span>{store.sold} sold</span>}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-muted-foreground transition-colors duration-100 group-hover:text-foreground"
                      aria-hidden
                    />
                  </a>
                </li>
              ))}
            </ul>
          </Tile>
        )}
      </div>

      <ToolFootnote>
        Maven is not affiliated with these stores, and results may not match
        what you meant.
      </ToolFootnote>
    </section>
  );
};
