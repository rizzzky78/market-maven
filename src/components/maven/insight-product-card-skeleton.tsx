import { FC } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AttributeTileSkeleton,
  tileClass,
  ToolHeaderSkeleton,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/** Placeholder hero tile: photo well beside title, price and actions. */
const HeroSkeleton: FC<{ actions: number }> = ({ actions }) => (
  <div className={cn(tileClass, "flex flex-col gap-4 md:flex-row")}>
    <Skeleton className="aspect-square w-full md:w-2/5" />
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-6 w-full md:h-8" />
      <Skeleton className="h-6 w-2/3 md:h-8" />
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-36" />
      </div>
      <Skeleton className="h-3.5 w-1/2" />
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        {Array.from({ length: actions }, (_, index) => (
          <Skeleton
            key={index}
            className={cn("h-9 rounded-full", index === 0 ? "w-44" : "w-28")}
          />
        ))}
      </div>
    </div>
  </div>
);

/**
 * Placeholder of the global search result (`search`) and of the global
 * product details (`details`), with the same tiles as their views.
 */
export const InsightProductCardSkeleton: FC<{
  type?: "search" | "details";
}> = ({ type = "search" }) => (
  <div className="flex w-full flex-col gap-3" aria-hidden>
    <ToolHeaderSkeleton />
    <HeroSkeleton actions={type === "search" ? 1 : 3} />
    {type === "search" ? (
      <div className={cn(tileClass, "flex flex-col gap-3")}>
        <Skeleton className="h-4 w-32" />
        {[0, 1].map((index) => (
          <div key={index} className="flex items-center gap-3 py-1">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="size-4" />
          </div>
        ))}
      </div>
    ) : (
      <div className="grid gap-3 sm:grid-cols-2">
        <AttributeTileSkeleton />
        <AttributeTileSkeleton rows={3} />
      </div>
    )}
  </div>
);
