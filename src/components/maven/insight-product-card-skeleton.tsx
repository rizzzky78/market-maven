import { FC } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AttributeTileSkeleton,
  skeletonTileClass,
  ToolHeaderSkeleton,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/**
 * Hero card of a product: photos in a fixed column beside the facts and
 * actions from `md`, stacked below it. Shared by the search result and the
 * details views and their skeletons.
 */
export const heroGridClass =
  "grid gap-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:gap-5 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]";

/** Placeholder hero card: photo well beside title, price and actions. */
export const HeroSkeleton: FC<{ actions: number; eyebrow?: boolean }> = ({
  actions,
  eyebrow = true,
}) => (
  <div className={cn(skeletonTileClass, heroGridClass)}>
    <Skeleton className="aspect-square w-full max-w-72 justify-self-center rounded-xl md:max-w-none" />
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        {eyebrow && <Skeleton className="h-3 w-16" />}
        <Skeleton className="h-6 w-full md:h-8" />
        <Skeleton className="h-6 w-2/3 md:h-8" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-36 md:h-10" />
      </div>
      <Skeleton className="h-4 w-1/2" />
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        {Array.from({ length: actions }, (_, index) => (
          <Skeleton
            key={index}
            className={cn("h-9 rounded-full", index === 0 ? "w-48" : "w-28")}
          />
        ))}
      </div>
    </div>
  </div>
);

/** Placeholder of one store result card: icon chip, two lines, chevron. */
const StoreCardSkeleton: FC = () => (
  <div className={cn(skeletonTileClass, "flex items-center gap-3 p-3")}>
    <Skeleton className="size-10 shrink-0 rounded-xl" />
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-3 w-2/3" />
    </div>
    <Skeleton className="size-4 shrink-0" />
  </div>
);

/**
 * Placeholder of the global search result (`search`) and of the global
 * product details (`details`), with the same cards as their views.
 */
export const InsightProductCardSkeleton: FC<{
  type?: "search" | "details";
}> = ({ type = "search" }) => (
  <div className="flex w-full flex-col gap-3" aria-hidden>
    <ToolHeaderSkeleton />
    <HeroSkeleton actions={type === "search" ? 1 : 3} eyebrow={type === "search"} />
    {type === "search" ? (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 px-1">
          <Skeleton className="size-4" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <StoreCardSkeleton />
          <StoreCardSkeleton />
        </div>
      </div>
    ) : (
      <div className="grid gap-3 sm:grid-cols-2">
        <AttributeTileSkeleton />
        <AttributeTileSkeleton rows={3} />
      </div>
    )}
  </div>
);
