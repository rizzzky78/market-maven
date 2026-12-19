import { FC } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  skeletonTileClass,
  tileClass,
  ToolHeaderSkeleton,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/** 1 column at base, 2 from `sm`, 3 on `lg`; every card is the same size. */
export const recommendationGridClass =
  "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3";

export const recommendationTileClass = cn(
  tileClass,
  "flex min-h-11 flex-col gap-2 text-left"
);

/** Placeholder of the recommendations view, with the same cards and widths. */
export const RecommendationSkeleton: FC = () => (
  <div className="flex w-full flex-col gap-3" aria-hidden>
    <ToolHeaderSkeleton actions={0} />
    <div className={recommendationGridClass}>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className={cn(skeletonTileClass, "flex min-h-11 flex-col gap-2")}
        >
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
          <div className="mt-2 flex items-center gap-1.5">
            <Skeleton className="size-3.5" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
      ))}
    </div>
  </div>
);
