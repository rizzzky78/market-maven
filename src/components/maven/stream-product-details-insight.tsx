/* eslint-disable @next/next/no-img-element */
"use client";

import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { FC, useEffect, useRef, useState } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { ErrorMessage } from "./error-message";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@radix-ui/react-tooltip";
import {
  Search,
  FlipHorizontal,
  SquareArrowOutUpRightIcon,
  Info,
  ChevronUp,
  Loader2,
} from "lucide-react";
import { Button } from "../ui/button";
import { Carousel, CarouselContent, CarouselItem } from "../ui/carousel";
import { ExtendedMessage } from "./extended-message";
import { MemoProductDetailsInsight } from "./memo-product-details-insight";
import { ShareButton } from "./share-button";
import Link from "next/link";
import { InsightProductCardSkeleton } from "./insight-product-card-skeleton";
import { DetailsGlobal, ProductDetails } from "@/lib/types/product";

type StreamProductDetailsProps = {
  content: Streamed<Record<string, any>>;
  callId: string;
  data: ProductDetails<DetailsGlobal>["object"];
};

export const StreamProductDetailsInsight: FC<StreamProductDetailsProps> = ({
  callId,
  content,
  data,
}) => {
  const [raw, error] = readStreamed(content);
  const [dataStream, setDataStream] = useState<Record<string, any>>({});

  const [open, setOpen] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (raw) setDataStream(raw);
  }, [raw]);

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

  if (error) {
    return (
      <ErrorMessage
        errorName="Stream Object Parsing Operation Failed"
        reason="There was an error while parsing the streamable-value input."
        raw={{ trace: raw }}
      />
    );
  }

  const { externalData, previousData, snapshots } = data;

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
              <Loader2 className="size-4 animate-spin" />
            </div>
          </div>

          <div className="w-full border rounded-2xl px-4 md:pt-2 pb-2">
            <div className="md:pt-6 flex space-y-6 md:space-y-0 flex-col-reverse md:flex-row-reverse justify-between lg:min-h-[360px] items-start">
              <div className="pl-2 md:pl-4 flex flex-col space-y-4 lg:justify-start h-full w-full lg:max-w-[350px]">
                <div className="flex flex-col space-y-1">
                  <p className="lowercase text-xs text-muted-foreground">
                    Product Details for:
                  </p>
                  <div className="text-2xl md:text-3xl lg:text-4xl line-clamp-4 font-semibold text-foreground leading-tight">
                    <h4>{previousData.title}</h4>
                  </div>
                </div>
                <div className="pt-5 flex flex-col text-foreground">
                  <p className="opacity-70 text-xs">estimated price:</p>
                  <p className="text-xl md:text-2xl">
                    {previousData.estimatedPrice}
                  </p>
                </div>

                <div className="w-full flex items-center justify-center md:justify-start py-[20px] space-x-4">
                  <TooltipProvider>
                    <Tooltip delayDuration={100}>
                      <TooltipTrigger asChild>
                        <Button
                          variant={"outline"}
                          size={"sm"}
                          className="rounded-xl h-9 text-md px-4 font-normal"
                          disabled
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
                          <Link
                            href={`#${previousData.referenceCallId}`}
                            className="group text-muted-foreground"
                          >
                            <SquareArrowOutUpRightIcon className="size-5 group-hover:text-foreground transition-colors duration-300" />
                          </Link>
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
                <div className="pb-7 lg:pb-0 flex flex-col px-2 md:px-4">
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

            <div className="w-full">
              <div className="transition-all duration-500 border-y border-muted w-full py-3 px-2 lg:px-4 mt-4 mb-3 flex items-center justify-between"
                style={{
                  borderColor: open ? "" : "transparent",
                }}
              >
                <div className="flex items-start space-x-2">
                  <Info className="size-4 shrink-0 text-muted-foreground" />
                  <p className="text-xs pr-1">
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
                  disabled
                />
                <Button
                  variant={"outline"}
                  size={"icon"}
                  onClick={() => setOpen((prev) => !prev)}
                  className="rounded-full shrink-0 size-9"
                  disabled
                >
                  <div>
                    <ChevronUp className="size-3 shrink-0" />
                  </div>
                </Button>
              </div>
            </div>

            {open && (
                <div
                  style={{ overflow: "hidden" }}
                >
                  <div className="px-0 md:px-4">
                    <MemoProductDetailsInsight data={[dataStream]} />
                    <div className="mt-6 flex items-center space-x-2 justify-start">
                      <Info className="size-4 text-muted-foreground" />
                      <p className="text-xs">
                        AI generated information, for reference only.
                      </p>
                    </div>
                  </div>
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};
