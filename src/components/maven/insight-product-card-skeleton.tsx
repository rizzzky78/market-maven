import { Skeleton } from "@/components/ui/skeleton";
import { ChevronUp, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FC } from "react";
import { cn } from "@/lib/utils";

export const InsightProductCardSkeleton: FC<{
  type?: "search" | "details";
}> = ({ type = "search" }) => {
  return (
    <div className="w-full">
      <div className="w-full border rounded-2xl px-4 py-2">
        <div
          className={cn(
            "pt-4 md:pt-6 flex flex-col-reverse justify-between h-full",
            type === "search" ? "md:flex-row" : "md:flex-row-reverse"
          )}
        >
          <div className="pl-4 flex flex-col justify-between w-full h-full md:max-w-sm">
            <div className="flex flex-col space-y-3">
              <Skeleton className="w-full max-w-[340px] lg:max-w-[230px] h-6" />
              <Skeleton className="w-[190px] lg:max-w-[170px] h-6" />
            </div>
            <div className="pt-7 flex flex-col space-y-2">
              <Skeleton className="h-4 w-[90px]" />
              <Skeleton className="h-5 w-[150px]" />
            </div>
            <div className="w-full flex justify-center md:justify-start">
              <Skeleton className="mt-8 h-10 w-[150px] rounded-full" />
            </div>
          </div>
          <div
            className={cn(
            "h-full w-full md:max-w-sm flex justify-center",
              type === "search" ? "md:justify-end" : "md:justify-start"
            )}
          >
            <div className="flex flex-col pb-6 px-2 md:px-4">
              <Skeleton className="aspect-square w-full max-w-[400px] md:max-w-[220px] lg:max-w-[260px] rounded-2xl md:rounded-xl" />
              <Skeleton className="mt-3 h-4 w-[140px]" />
            </div>
          </div>
        </div>
        <div>
          <div className="w-full py-3 px-2 lg:px-4 mt-8 mb-3 flex items-center justify-between">
            <div className="flex items-start space-x-2">
              <Info className="size-4 shrink-0 text-muted-foreground" />
              <div className="w-full flex flex-col space-y-2">
                <Skeleton className="w-full max-w-[340px] lg:max-w-[500px] h-4" />
                <Skeleton className="w-full max-w-[260px] lg:max-w-[300px] h-4" />
              </div>
            </div>
            <Button
              variant={"outline"}
              size={"icon"}
              className="rounded-full shrink-0 size-9"
              disabled
            >
              <ChevronUp className="size-3 shrink-0 rotate-180" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
