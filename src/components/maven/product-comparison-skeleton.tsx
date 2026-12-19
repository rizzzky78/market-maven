import { FC } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AttributeTileSkeleton,
  tileClass,
  ToolHeaderSkeleton,
} from "@/components/maven/tool-tile";

/** Placeholder of the comparison view, with the same tiles and widths. */
export const ProductComparisonSkeleton: FC = () => (
  <div className="flex w-full flex-col gap-3" aria-hidden>
    <ToolHeaderSkeleton />
    <div className={`${tileClass} flex flex-col gap-4`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <Skeleton className="h-7 w-full sm:flex-1 md:h-8" />
        <Skeleton className="h-3 w-5" />
        <Skeleton className="h-7 w-4/5 sm:flex-1 md:h-8" />
      </div>
      <div className="flex gap-2 border-t pt-3">
        <Skeleton className="size-4 shrink-0" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
    <Skeleton className="h-9 w-44 rounded-full" />
    <div className="grid gap-3 sm:grid-cols-2">
      <AttributeTileSkeleton />
      <AttributeTileSkeleton rows={3} />
      <AttributeTileSkeleton rows={3} />
      <AttributeTileSkeleton />
    </div>
  </div>
);
