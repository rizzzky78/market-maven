"use client";

import {
  ArrowUpRight,
  Copy,
  CopyCheck,
  Loader,
  MapPin,
  ShieldCheck,
  Star,
  Store,
} from "lucide-react";
import Image from "next/image";
import { FC, useState } from "react";
import { toast } from "sonner";
import { generateId } from "ai";
import { Product } from "@/lib/types/product";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  iconButtonClass,
  primaryActionClass,
  secondaryActionClass,
} from "@/components/maven/tool-tile";
import {
  productTileClass,
  productWellClass,
} from "@/components/maven/product-card-skeleton";
import { cn } from "@/lib/utils";

interface ProductProps {
  product: Partial<Product>;
  isFinished?: boolean;
  isSharedContent?: boolean;
  /** The top match: the one feature tile of the grid (2 by 2 on lg). */
  feature?: boolean;
}

const IconAction: FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <Tooltip delayDuration={100}>
    <TooltipTrigger asChild>{children}</TooltipTrigger>
    <TooltipContent className="rounded-lg">{label}</TooltipContent>
  </Tooltip>
);

export const ProductCard: FC<ProductProps> = ({
  product,
  isFinished,
  isSharedContent,
  feature,
}) => {
  const { isGenerating } = useAppState();
  const { attach, detach, activeComparison } = useMavenStateController();
  const [copied, setCopied] = useState(false);

  const { title, image, price, rating, sold, link, store } = product;

  const copyLink = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    toast.success("Product link copied");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAttach = () => {
    detach();
    attach({
      product: {
        purpose: "get-product-details",
        title: title ?? "error-no-title",
        link: link ?? "error-no-link",
        callId: `tkp-${generateId()}`,
        source: "tokopedia",
      },
    });
  };

  const comparisonState = activeComparison
    ? activeComparison.for.length > 0
    : false;
  const isAskDisabled =
    isSharedContent || !isFinished || isGenerating || comparisonState;

  return (
    <article data-product className={productTileClass(feature)}>
      {/** Product photos ship on white, so the well stays white in every theme. */}
      <div className={cn(productWellClass(feature), "bg-white")}>
        {isFinished && image ? (
          <Image
            src={image}
            alt={title || "Product image"}
            fill
            sizes={feature ? "(min-width: 1024px) 32rem, 100vw" : "(min-width: 640px) 16rem, 6rem"}
            className="object-contain"
          />
        ) : (
          <Skeleton className="size-full rounded-none" />
        )}
      </div>

      <div className={cn("flex min-w-0 flex-1 flex-col gap-1.5", feature && "lg:flex-none")}>
        {feature && (
          <p className="text-xs font-medium text-muted-foreground">Top match</p>
        )}
        <h4
          title={title}
          className={cn(
            "line-clamp-2 font-medium",
            feature ? "text-base tracking-tight md:text-lg" : "text-sm"
          )}
        >
          {title || "Untitled product"}
        </h4>
        <p
          className={cn(
            "font-semibold tabular-nums",
            feature ? "text-lg md:text-2xl md:tracking-tight" : "text-[15px]"
          )}
        >
          {price ?? "-"}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
          <span className="flex items-center gap-1">
            <Star className="size-3.5 fill-warning text-warning" aria-hidden />
            <span className="sr-only">Rating</span>
            {rating ?? "-"}
          </span>
          {sold && (
            <>
              <span aria-hidden>·</span>
              {/** Marketplace values often carry their own word ("1rb+ terjual"). */}
              <span>{/sold|terjual/i.test(sold) ? sold : `${sold} sold`}</span>
            </>
          )}
        </div>
        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          <span className="flex min-w-0 items-center gap-1">
            <Store className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{store?.name ?? "-"}</span>
            {store?.isOfficial && (
              <span className="flex shrink-0 items-center gap-0.5 font-medium text-success">
                <ShieldCheck className="size-3.5" aria-hidden />
                Official
              </span>
            )}
          </span>
          {store?.location && (
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{store.location}</span>
            </span>
          )}
        </div>

        <TooltipProvider>
          <div className="mt-auto flex items-center gap-1 pt-1.5">
            {/** Only the top match carries the brand fill: one primary action per view. */}
            <Button
              className={cn(
                "flex-1",
                feature ? primaryActionClass : cn(secondaryActionClass, "h-8 text-xs")
              )}
              onClick={handleAttach}
              disabled={isAskDisabled}
              aria-label={`Ask Maven about ${title || "this product"}`}
            >
              {isFinished ? (
                "Ask Maven"
              ) : (
                <Loader className="animate-spin motion-reduce:animate-none" aria-hidden />
              )}
            </Button>
            <IconAction label="Copy product link">
              <Button
                variant="ghost"
                size="icon"
                className={iconButtonClass}
                onClick={copyLink}
                disabled={!link}
                aria-label="Copy product link"
              >
                {copied ? <CopyCheck aria-hidden /> : <Copy aria-hidden />}
              </Button>
            </IconAction>
            <IconAction label="Open product page">
              <Button
                asChild
                variant="ghost"
                size="icon"
                className={iconButtonClass}
              >
                <a
                  href={link || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open product page"
                >
                  <ArrowUpRight aria-hidden />
                </a>
              </Button>
            </IconAction>
          </div>
        </TooltipProvider>
      </div>
    </article>
  );
};
