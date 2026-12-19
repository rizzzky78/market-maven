import { FC } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { skeletonTileClass, tileClass } from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/**
 * Card layout of a product (tonal fill, no hairline). Standard cards are a
 * row (thumbnail beside the text) below `sm` and a column above it; the
 * feature card spans the grid and is a row on `sm` and `md`, a column on
 * `lg` where it spans two rows.
 */
export const productTileClass = (feature?: boolean, skeleton?: boolean) =>
  cn(
    skeleton ? skeletonTileClass : tileClass,
    "flex min-w-0 gap-3 p-3",
    feature
      ? "flex-col sm:col-span-2 sm:flex-row lg:row-span-2 lg:flex-col"
      : "flex-row sm:flex-col"
  );

export const productWellClass = (feature?: boolean) =>
  cn(
    "relative aspect-square shrink-0 overflow-hidden rounded-xl",
    feature
      ? "w-full max-w-72 self-center sm:w-2/5 sm:max-w-none sm:self-start lg:aspect-auto lg:min-h-80 lg:w-full lg:flex-1 lg:self-stretch"
      : "w-24 self-start sm:w-full"
  );

/** Placeholder of a `ProductCard`, with the same layout and widths. */
export const ProductCardSkeleton: FC<{ feature?: boolean }> = ({ feature }) => (
  <div className={productTileClass(feature, true)} aria-hidden>
    <Skeleton className={productWellClass(feature)} />
    <div className={cn("flex min-w-0 flex-1 flex-col gap-2", feature && "lg:flex-none")}>
      {feature && <Skeleton className="h-3 w-16" />}
      <Skeleton className={cn("w-full", feature ? "h-5" : "h-4")} />
      <Skeleton className={cn("w-2/3", feature ? "h-5" : "h-4")} />
      <Skeleton className={cn("w-1/2", feature ? "h-7" : "h-5")} />
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-3 w-3/5" />
      <div className="mt-auto flex items-center gap-1 pt-1.5">
        <Skeleton className={cn("flex-1 rounded-full", feature ? "h-9" : "h-8")} />
        <Skeleton className="size-8 rounded-full" />
        <Skeleton className="size-8 rounded-full" />
      </div>
    </div>
  </div>
);
