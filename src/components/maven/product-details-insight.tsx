/* eslint-disable @next/next/no-img-element */
"use client";

import { FC, useEffect, useRef, useState } from "react";
import { ChevronDown, FlipHorizontal, NotepadText, Play, Store } from "lucide-react";
import { LanguageModelUsage } from "ai";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/maven/share-button";
import { InsightProductCardSkeleton } from "@/components/maven/insight-product-card-skeleton";
import { ProductImageCarousel } from "@/components/maven/insight-product-card";
import { heroFacts, useAddToComparison } from "@/components/maven/product-details";
import { HoverCardUsage } from "@/components/maven/hover-card-usage";
import { ExtendedMessage } from "@/components/maven/extended-message";
import { AttributeGrid } from "@/components/maven/dynamic-object-render";
import { Markdown } from "@/components/maven/markdown";
import {
  BreakdownTabs,
  PendingStatus,
  primaryActionClass,
  SourceLink,
  Tile,
  TileLabel,
  tileClass,
  ToolFootnote,
  ToolHeader,
} from "@/components/maven/tool-tile";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { ExtendedToolResult } from "@/lib/types/ai";
import {
  DetailsGlobal,
  ExternalDataSources,
  MediaSnapshots,
  ProductDetails,
  ProductReference,
} from "@/lib/types/product";
import { cn } from "@/lib/utils";

/** YouTube video id of a watch, share or embed URL. */
const getYouTubeVideoId = (url: string): string | null => {
  const regex =
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
};

/** Related videos: one player and a row of thumbnails that switch it. */
const VideosTile: FC<{ videos: string[] }> = ({ videos }) => {
  const [selected, setSelected] = useState(0);
  const videoId = getYouTubeVideoId(videos[selected] ?? "");

  return (
    <Tile className="flex flex-col gap-3">
      <TileLabel icon={Play} meta={<span className="tabular-nums">{videos.length}</span>}>
        Related videos
      </TileLabel>
      {/** The player is third-party video: it keeps a black letterbox in every theme. */}
      <div className="aspect-video overflow-hidden rounded-md bg-black">
        {videoId ? (
          <iframe
            src={`https://www.youtube.com/embed/${videoId}`}
            title={`Product video ${selected + 1} of ${videos.length}`}
            className="size-full"
            allowFullScreen
          />
        ) : (
          <div className="flex size-full items-center justify-center text-white">
            <Play className="size-10" aria-hidden />
          </div>
        )}
      </div>
      {videos.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {videos.map((video, index) => {
            const id = getYouTubeVideoId(video);
            return (
              <button
                key={index}
                type="button"
                onClick={() => setSelected(index)}
                aria-pressed={selected === index}
                aria-label={`Play video ${index + 1}`}
                className={cn(
                  "h-14 w-24 shrink-0 overflow-hidden rounded-md border-2 bg-muted transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none",
                  selected === index
                    ? "border-brand"
                    : "border-transparent hover:border-input"
                )}
              >
                {id ? (
                  <img
                    src={`https://img.youtube.com/vi/${id}/mqdefault.jpg`}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <Play className="mx-auto size-4 text-muted-foreground" aria-hidden />
                )}
              </button>
            );
          })}
        </div>
      )}
    </Tile>
  );
};

interface DetailsInsightViewProps {
  callId: string;
  previousData: ProductReference;
  snapshots: MediaSnapshots;
  details: Record<string, unknown> | undefined;
  /** Raw notes of the researcher; absent while streaming. */
  markdown?: string;
  externalData?: Partial<ExternalDataSources>;
  /** The details are still streaming: actions wait until they settle. */
  pending?: boolean;
  isSharedContent?: boolean;
  usage?: LanguageModelUsage;
  defaultOpen?: boolean;
}

/**
 * Global product details as tiles: a hero tile (photos, title, estimated
 * price, compare and store actions), then the extracted attribute tiles
 * (specifications, pros and cons, verdict) with the raw notes as a second
 * reading, and the related videos. Shared by the streaming and the final view.
 */
export const DetailsInsightView: FC<DetailsInsightViewProps> = ({
  callId,
  previousData,
  snapshots,
  details,
  markdown,
  externalData,
  pending,
  isSharedContent,
  usage,
  defaultOpen = true,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const { isGenerating } = useAppState();
  const locked = pending || isSharedContent;
  /** The previous search may carry no media (Tokopedia results, older saves). */
  const images = snapshots?.images ?? [];
  const videos = snapshots?.videos ?? [];
  /** A Tokopedia search reference carries no title or price: fall back to the extracted facts. */
  const facts = heroFacts(details);
  const title = previousData.title || facts.title;
  const price = previousData.estimatedPrice || facts.price;
  const compare = useAddToComparison(callId, title ?? "");

  /** In a live reply the view rises in once, also across its stream and final view. */
  const enterRef = useRef<HTMLDivElement>(null);
  useStaggerIn(enterRef, {
    selector: ":scope > *",
    count: 1,
    channel: "details-insight-view",
  });

  const showStores = () =>
    document.getElementById(previousData.referenceCallId)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

  const breakdown = <AttributeGrid data={details} channel="details-insight" />;

  return (
    <div ref={enterRef} className="flex w-full flex-col gap-6">
      {externalData?.tavily && externalData?.markdown && (
        <ExtendedMessage
          content={externalData.markdown}
          tavilyAnswer={externalData.tavily}
        />
      )}
      <section className="flex w-full flex-col gap-3" aria-label="Product details">
        <ToolHeader
          icon={NotepadText}
          label={
            <>
              Product details from{" "}
              <SourceLink href="https://serper.dev/">Serper</SourceLink> and{" "}
              <SourceLink href="https://tavily.com/">Tavily</SourceLink>
            </>
          }
          title={title}
          actions={
            <>
              {pending && <PendingStatus />}
              <ShareButton
                title="Product Details"
                subtitle={title}
                type="product-details"
                callId={callId}
                disabled={locked}
              />
            </>
          }
        />

        <section className={cn(tileClass, "flex flex-col gap-4 md:flex-row")}>
          {images.length > 0 && (
            <div className="min-w-0 md:w-2/5">
              <ProductImageCarousel images={images} title={title ?? "Product"} />
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            {title && (
              <h4 className="line-clamp-3 text-lg font-semibold tracking-tight md:text-2xl">
                {title}
              </h4>
            )}
            {price && (
              <div>
                <p className="text-xs text-muted-foreground">Estimated price</p>
                <p className="text-2xl font-semibold tabular-nums tracking-tight">
                  {price}
                </p>
              </div>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
              <Button
                className={cn(primaryActionClass, "h-9 px-4")}
                onClick={compare.add}
                disabled={locked || compare.unavailable}
              >
                <FlipHorizontal aria-hidden />
                Add to comparison
              </Button>
              <Button
                variant="outline"
                className="h-9 rounded-full px-4 shadow-none pointer-coarse:h-11"
                onClick={showStores}
              >
                <Store aria-hidden />
                Store links
              </Button>
              <Button
                variant="ghost"
                className="h-9 rounded-full px-3 pointer-coarse:h-11"
                onClick={() => setOpen((prev) => !prev)}
                disabled={pending || isGenerating}
                aria-expanded={open}
              >
                {open ? "Hide details" : "Show details"}
                <ChevronDown
                  className={cn(
                    "transition-transform duration-200 motion-reduce:transition-none",
                    open && "rotate-180"
                  )}
                  aria-hidden
                />
              </Button>
              {usage && (
                <span className="hidden md:inline-flex">
                  <HoverCardUsage usage={usage} />
                </span>
              )}
            </div>
          </div>
        </section>

        {open && (
          <>
            {markdown ? (
              <BreakdownTabs
                breakdown={breakdown}
                altLabel="Notes"
                alt={<Markdown className="selection:bg-brand/20">{markdown}</Markdown>}
              />
            ) : (
              breakdown
            )}
            {!pending && videos.length > 0 && (
              <VideosTile videos={videos} />
            )}
          </>
        )}

        <ToolFootnote>
          AI generated information, for reference only. Maven is not affiliated
          with these stores.
        </ToolFootnote>
      </section>
    </div>
  );
};

export type ProductDetailsInsightProps = {
  content: ExtendedToolResult<
    {
      query: string;
      source?: "global" | "tokopedia";
      callId: string;
      link?: string;
    },
    ProductDetails<DetailsGlobal>
  >;
  isSharedContent?: boolean;
  opened?: boolean;
  usage?: LanguageModelUsage;
};

export const ProductDetailsInsight: FC<ProductDetailsInsightProps> = ({
  content,
  isSharedContent,
  usage,
  opened = true,
}) => {
  /** Radix tab ids differ between server and client render; mount first. */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <InsightProductCardSkeleton type="details" />;

  const {
    callId,
    object: { previousData, snapshots, externalData, productDetails, markdown },
  } = content.data;

  return (
    <DetailsInsightView
      callId={callId}
      previousData={previousData}
      snapshots={snapshots}
      details={productDetails}
      markdown={markdown}
      externalData={externalData}
      isSharedContent={isSharedContent}
      usage={usage}
      defaultOpen={opened}
    />
  );
};
