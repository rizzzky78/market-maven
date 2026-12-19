import { FC } from "react";
import { MessageCircleQuestion } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { skeletonTileClass, TileLabel } from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/** Placeholder of the inquiry card, with the same rows and widths. */
export const InquirySkeleton: FC = () => (
  <div className={cn(skeletonTileClass, "flex flex-col gap-4")} role="status">
    <TileLabel icon={MessageCircleQuestion}>
      Maven needs a detail
      <span className="sr-only">, preparing the question</span>
    </TileLabel>
    <Skeleton className="h-6 w-3/4" />
    <div className="grid gap-2 sm:grid-cols-2">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className="flex min-h-11 items-center gap-3 rounded-xl bg-background px-3 py-2"
        >
          <Skeleton className="size-4 rounded-full" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
      ))}
    </div>
    <div className="flex flex-col gap-1.5">
      <Skeleton className="h-3.5 w-32" />
      <Skeleton className="h-10 w-full rounded-xl" />
    </div>
    <div className="flex justify-end gap-2">
      <Skeleton className="h-9 w-14 rounded-full" />
      <Skeleton className="h-9 w-24 rounded-full" />
    </div>
  </div>
);
