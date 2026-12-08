/* eslint-disable @next/next/no-img-element */
"use client";

import { FC, useEffect, useRef, useState } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import {
  Play,
  Search,
  Info,
  ChevronUp,
  FlipHorizontal,
  SquareArrowOutUpRightIcon,
  TextQuote,
  SquareMenu,
} from "lucide-react";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { ShareButton } from "@/components/maven/share-button";
import { Button } from "@/components/ui/button";
import { InsightProductCardSkeleton } from "@/components/maven/insight-product-card-skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { LanguageModelUsage } from "ai";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { HoverCardUsage } from "@/components/maven/hover-card-usage";
import { ExtendedToolResult } from "@/lib/types/ai";
import { MemoProductDetailsInsight } from "@/components/maven/memo-product-details-insight";
import { ExtendedMessage } from "@/components/maven/extended-message";
import { DetailsGlobal, ProductDetails } from "@/lib/types/product";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Markdown } from "./markdown";

// Helper function to extract YouTube video ID from URL
const getYouTubeVideoId = (url: string): string | null => {
  const regex =
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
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
  opened = false,
}) => {
  const [selectedVideoIndex, setSelectedVideoIndex] = useState(0);
  const [open, setOpen] = useState(opened);
  const [mounted, setMounted] = useState(false);
  const { isGenerating } = useAppState();

  const { activeComparison, addToComparison, attachment } =
    useMavenStateController();

  const {
    args,
    data: {
      callId,
      object: {
        previousData,
        snapshots,
        externalData,
        productDetails,
        markdown,
      },
    },
  } = content;

  const attachComparison = () => {
    addToComparison({
      for: { title: args.query, callId },
    });
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  /** In a live reply the view's sections rise in once, also across its stream and final view. */
  const enterRef = useRef<HTMLDivElement>(null);
  useStaggerIn(enterRef, {
    selector: ":scope > *",
    count: mounted ? 1 : 0,
    channel: "details-insight-view",
  });

  if (!mounted) {
    return <InsightProductCardSkeleton type="details" />;
  }

  const comparisonState = activeComparison
    ? activeComparison.for.length === 2 ||
      Boolean(activeComparison.for.find((v) => v.callId === callId))
    : false;

  const isButtonDisabled = Boolean(attachment) || comparisonState;

  const sharedContent = isSharedContent ?? false;

  return (
    <div ref={enterRef} className="w-full">
      {externalData?.tavily && externalData?.markdown && (
        <ExtendedMessage
          content={externalData.markdown}
          tavilyAnswer={externalData.tavily}
        />
      )}
      <div className="w-full mt-4">
        {/* Header */}
        <div className="w-full mb-5">
          <div className="z-10 absolute ml-4 -mt-4">
            <div className="rounded-full border bg-background text-muted-foreground py-1 pl-2 pr-3 flex items-center space-x-2">
              <Search className="size-4 text-muted-foreground" />
              <p className="text-xs font-semibold">
                Product Details by{" "}
                <Link
                  href={"https://serper.dev/"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand underline-offset-2 hover:underline"
                >
                  Serper
                </Link>{" "}
                &{" "}
                <Link
                  href={"https://tavily.com/"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-destructive hover:text-destructive/80"
                >
                  Tavily
                </Link>
              </p>
            </div>
          </div>

          <div className="flex justify-center w-full">
            <div className="w-full border rounded-2xl px-4 md:pt-2 pb-2">
              <div className="md:pt-6 flex space-y-6 md:space-y-0 flex-col-reverse md:flex-row-reverse justify-between lg:min-h-[360px] items-start">
                <div className="pl-2 md:px-2 flex flex-col space-y-4 lg:justify-start h-full w-full lg:max-w-[350px]">
                  <div className="w-full flex flex-col space-y-1">
                    <p className="lowercase text-xs text-muted-foreground">
                      Product Details for:
                    </p>
                    <div className="text-2xl md:text-3xl lg:text-4xl line-clamp-4 font-semibold text-foreground leading-tight">
                      <h4>{previousData.title}</h4>
                    </div>
                  </div>
                  <div className="pt-5 flex flex-col text-foreground">
                    <p className="opacity-50 text-xs">estimated price:</p>
                    <p className="text-xl md:text-2xl">
                      {previousData.estimatedPrice}
                    </p>
                  </div>

                  <div className="w-full flex items-center justify-center md:justify-start py-[20px] space-x-2 md:space-x-4">
                    <TooltipProvider>
                      <Tooltip delayDuration={100}>
                        <TooltipTrigger asChild>
                          <Button
                            variant={"outline"}
                            size={"sm"}
                            className="rounded-xl h-12 md:h-9 text-md px-6 md:px-4 font-normal"
                            onClick={attachComparison}
                            disabled={sharedContent ? true : isButtonDisabled}
                          >
                            <FlipHorizontal className="size-4 text-muted-foreground" />
                            <span>Compare</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="rounded-xl">
                          <p className="max-w-sm font-semibold">
                            Attach to products comparison
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                      <Tooltip delayDuration={100}>
                        <TooltipTrigger asChild>
                          <div>
                            <Button
                              variant={"ghost"}
                              className="h-12 md:size-9 rounded-full group text-muted-foreground"
                              onClick={() => {
                                const target = document.getElementById(
                                  previousData.referenceCallId
                                );
                                if (target) {
                                  target.scrollIntoView({
                                    behavior: "smooth",
                                    block: "center",
                                    inline: "end",
                                  });
                                }
                              }}
                            >
                              <SquareArrowOutUpRightIcon className="size-5 group-hover:text-foreground transition-colors duration-300" />
                            </Button>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="rounded-xl">
                          <p className="max-w-sm font-semibold">
                            See the available store links
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>

                <div className="h-full md:max-w-sm flex items-start justify-center w-full md:justify-start">
                  <div className="pb-7 lg:pb-0 flex flex-col px-2">
                    <Carousel className="lg:max-w-[340px] h-full flex items-center pb-2 justify-center w-full">
                      <CarouselContent className="">
                        {snapshots.images.map((image, index) => (
                          <CarouselItem key={index}>
                            <div className="p-2 cursor-grab active:cursor-grabbing aspect-square bg-muted rounded-2xl lg:rounded-xl overflow-hidden">
                              <img
                                src={image || "/placeholder.svg"}
                                alt={`Product image ${index + 1}`}
                                className="w-full h-full object-contain" />
                            </div>
                          </CarouselItem>
                        ))}
                      </CarouselContent>
                    </Carousel>
                    <p className="text-muted-foreground text-xs">
                      *swipe to explore images
                    </p>
                  </div>
                </div>
              </div>

              <div className="hidden md:flex justify-start">
                {usage && <HoverCardUsage usage={usage} />}
              </div>

              <div className="w-full">
                <div className="transition-all duration-500 border-y border-muted w-full py-3 px-2 lg:px-4 mt-4 mb-3 flex items-center justify-between"
                  style={{
                    borderColor: open ? "" : "transparent",
                  }}
                >
                  <div className="flex items-start space-x-2">
                    <Info className="size-4 shrink-0 text-muted-foreground" />
                    <p className="text-xs pr-1.5">
                      Maven is not affiliated with the relevant online
                      marketplace, the displayed results may not match the
                      user&apos;s intent.
                    </p>
                  </div>
                  <ShareButton
                    title={"Product Details"}
                    subtitle={previousData.title}
                    type={"product-details"}
                    callId={callId}
                    disabled={isSharedContent}
                  />
                  <Button
                    variant={"outline"}
                    size={"icon"}
                    onClick={() => setOpen((prev) => !prev)}
                    className="rounded-full shrink-0 size-9"
                    disabled={isGenerating}
                  >
                    <div>
                      <ChevronUp className="size-3 shrink-0" />
                    </div>
                  </Button>
                </div>
              </div>

              {open && (
                  <div>
                    <div className="px-0 md:px-4">
                      <Tabs defaultValue="object">
                        <div className="w-full flex justify-end">
                          <TabsList className="rounded-full h-[38px]">
                            <TabsTrigger
                              value="object"
                              className="size-8 flex items-center justify-center rounded-full"
                            >
                              <TextQuote className="size-4 shrink-0" />
                            </TabsTrigger>
                            <TabsTrigger
                              value="markdown"
                              className="size-8 flex items-center justify-center rounded-full"
                            >
                              <SquareMenu className="size-4 shrink-0" />
                            </TabsTrigger>
                          </TabsList>
                        </div>
                        <TabsContent value="object">
                          <ScrollArea className="h-[500px] w-full">
                            <MemoProductDetailsInsight
                              data={[productDetails]}
                            />
                          </ScrollArea>
                        </TabsContent>
                        <TabsContent value="markdown">
                          <ScrollArea className="h-[500px] w-full">
                            <Markdown className="selection:bg-brand/20">
                              {markdown ?? "ERROR - CONTENT NOT EXIST"}
                            </Markdown>
                          </ScrollArea>
                        </TabsContent>
                      </Tabs>
                      <div className="mt-6 flex items-center space-x-2 justify-start">
                        <Info className="size-4 text-muted-foreground" />
                        <p className="text-xs">
                          AI generated information, for reference only.
                        </p>
                      </div>
                    </div>

                    <div>
                      <Separator className="my-10" />
                    </div>

                    <div className="flex flex-col px-0 md:px-4 pb-4">
                      <div className="">
                        <div className="mb-3">
                          <p className="text-sm text-foreground">
                            Related Videos
                          </p>
                        </div>
                        <div className="flex justify-center">
                          <div className="pt-0 space-y-3 w-[400px] md:w-full">
                            {/* Main Video Player */}
                            <div className="aspect-video rounded-md overflow-hidden">
                              {(() => {
                                const videoId = getYouTubeVideoId(
                                  snapshots.videos[selectedVideoIndex]
                                );
                                return videoId ? (
                                  <iframe
                                    src={`https://www.youtube.com/embed/${videoId}`}
                                    title={`Product video ${
                                      selectedVideoIndex + 1
                                    }`}
                                    className="w-full h-full"
                                    allowFullScreen
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                                    <Play className="w-12 h-12" />
                                  </div>
                                );
                              })()}
                            </div>

                            {/* Video Thumbnails */}
                            <div className="flex gap-2 overflow-x-auto pb-2 justify-start">
                              {snapshots.videos.map((video, index) => {
                                const videoId = getYouTubeVideoId(video);
                                return (
                                  <button
                                    key={index}
                                    onClick={() => setSelectedVideoIndex(index)}
                                    className={`shrink-0 w-[100px] h-[60px] rounded-lg border-2 overflow-hidden transition-colors ${
                                      selectedVideoIndex === index
                                        ? "border-brand"
                                        : "bg-muted/50 hover:border-foreground/30"
                                    }`}
                                  >
                                    {videoId ? (
                                      <img
                                        src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
                                        alt={`Video ${index + 1}`}
                                        className="w-full h-full object-cover" />
                                    ) : (
                                      <div className="w-full h-full bg-muted flex items-center justify-center">
                                        <Play className="w-4 h-4 text-muted-foreground" />
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
