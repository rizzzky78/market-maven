import { FC } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AttributeTileSkeleton,
  skeletonTileClass,
  ToolHeaderSkeleton,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/** Placeholder of one compared product: an inset well with label and name. */
const ProductWellSkeleton: FC<{ width: string }> = ({ width }) => (
  <div className="flex min-w-0 flex-col gap-1.5 rounded-xl bg-background p-3 sm:flex-1">
    <Skeleton className="h-3 w-16" />
    <Skeleton className={cn("h-5 md:h-6", width)} />
  </div>
);

/** Placeholder of the comparison view, with the same cards and widths. */
export const ProductComparisonSkeleton: FC = () => (
  <div className="flex w-full flex-col gap-3" aria-hidden>
    <ToolHeaderSkeleton />
    <div className={cn(skeletonTileClass, "flex flex-col gap-4")}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <ProductWellSkeleton width="w-full" />
        <Skeleton className="h-5 w-8 self-center rounded-full" />
        <ProductWellSkeleton width="w-4/5" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="size-4 shrink-0" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
    <Skeleton className="h-9 w-44 rounded-full" />
    <div className="gap-3 sm:columns-2 [&>*]:mb-3 [&>*]:break-inside-avoid">
      <AttributeTileSkeleton />
      <AttributeTileSkeleton rows={3} />
      <AttributeTileSkeleton rows={3} />
      <AttributeTileSkeleton />
    </div>
  </div>
);
