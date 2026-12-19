/* eslint-disable @next/next/no-img-element */
"use client";

import { FC, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  MapPin,
  MessageSquareText,
  Search,
  ShieldCheck,
  Star,
  Store,
} from "lucide-react";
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
import {
  heroGridClass,
  InsightProductCardSkeleton,
} from "@/components/maven/insight-product-card-skeleton";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { HoverCardUsage } from "@/components/maven/hover-card-usage";
import { ExtendedToolResult } from "@/lib/types/ai";
import { GlobalSearchResult, SearchProductResult } from "@/lib/types/product";
import {
  primaryActionClass,
  ResultCardContent,
  ResultCardIcon,
  resultCardClass,
  SourceLink,
  TileLabel,
  tileClass,
  tokenClass,
  ToolFootnote,
  ToolHeader,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

const carouselControlClass =
  "bg-surface-raised shadow-sm disabled:opacity-0 pointer-coarse:size-11";

/**
 * Product photos in a white well (product photos ship on white, so the well
 * stays white in every theme), with previous and next controls and a
 * counter once there is more than one photo.
 */
export const ProductImageCarousel: FC<{ images: string[]; title: string }> = ({
  images,
  title,
}) => (
  <Carousel className="w-full max-w-72 self-start justify-self-center md:max-w-none">
    <CarouselContent>
      {images.map((image, index) => (
        <CarouselItem key={index}>
          <div className="aspect-square overflow-hidden rounded-xl bg-white">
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
 * A global (Serper) search result: a hero card with the photos, title,
 * estimated price and the primary ask action, then the stores that sell it
 * as clickable result cards. The header carries the `callId` anchor that the details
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

  const stores = object.availableStore;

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
        <section data-tile className={cn(tileClass, heroGridClass)}>
          <ProductImageCarousel images={object.images} title={object.title} />
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-medium text-muted-foreground">Top match</p>
              <h4 className="line-clamp-3 text-lg font-semibold tracking-tight md:text-2xl">
                {object.title}
              </h4>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Estimated price</p>
              <p className="text-2xl font-semibold tabular-nums tracking-tight md:text-[32px]">
                {object.estimatedPrice}
              </p>
            </div>
            <p className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
              Sold by {stores.length} {stores.length === 1 ? "store" : "stores"} on
              <span className={cn(tokenClass, "capitalize")}>{object.marketSource}</span>
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
              <Button
                className={primaryActionClass}
                onClick={handleAttach}
                disabled={isAskDisabled}
              >
                <MessageSquareText aria-hidden />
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

        {stores.length > 0 && (
          <section data-tile className="flex flex-col gap-2" aria-label="Available stores">
            <TileLabel
              icon={Store}
              meta={<span className="tabular-nums">{stores.length}</span>}
              className="px-1"
            >
              Available stores
            </TileLabel>
            <ul className="grid gap-2 sm:grid-cols-2">
              {stores.map((store, index) => (
                <li key={`${store.link}-${index}`} className="min-w-0">
                  <a
                    href={store.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${store.name}, opens the store page`}
                    className={resultCardClass}
                  >
                    <ResultCardContent
                      media={<ResultCardIcon icon={Store} />}
                      trailing={ArrowUpRight}
                      title={
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate">{store.name}</span>
                          {store.isOfficial && (
                            <span className="flex shrink-0 items-center gap-0.5 text-xs font-normal text-success">
                              <ShieldCheck className="size-3.5" aria-hidden />
                              Official
                            </span>
                          )}
                        </span>
                      }
                      subtitle={
                        <>
                          {store.location && (
                            <span className="flex min-w-0 items-center gap-1">
                              <MapPin className="size-3 shrink-0" aria-hidden />
                              <span className="truncate">{store.location}</span>
                            </span>
                          )}
                          {store.rating && store.rating !== "-" && (
                            <span className="flex items-center gap-1">
                              <Star className="size-3 fill-warning text-warning" aria-hidden />
                              <span className="sr-only">Rating</span>
                              {store.rating}
                            </span>
                          )}
                          {store.sold && store.sold !== "-" && <span>{store.sold} sold</span>}
                        </>
                      }
                    />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <ToolFootnote>
        Maven is not affiliated with these stores, and results may not match
        what you meant.
      </ToolFootnote>
    </section>
  );
};
