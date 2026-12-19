"use client";

import { Button } from "../ui/button";
import { MoveUpRight, X } from "lucide-react";
import { FC } from "react";
import { ProductCompare } from "@/lib/types/ai";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "../ui/tooltip";

interface BadgeProps {
  compare: ProductCompare;
  onRemove: (callId: string) => void;
  onSubmit: () => Promise<void>;
}

/**
 * Products picked for comparison, shown as a compact tile on top of the
 * composer: one removable row per product, a placeholder until both are
 * picked, and the Compare action.
 */
export const AttachCompareBadge: FC<BadgeProps> = ({
  compare,
  onRemove,
  onSubmit,
}) => {
  const ready = compare.for.length === 2;

  return (
    <div className="flex animate-in flex-col gap-2 rounded-2xl bg-muted p-2 duration-200 fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
      <div className="flex items-center justify-between gap-2 pl-1">
        <p className="text-xs text-muted-foreground tabular-nums">
          Comparing {compare.for.length} of 2
        </p>
        <TooltipProvider>
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size={"sm"}
                className="h-8 gap-1 rounded-full bg-brand px-3 text-brand-foreground hover:bg-brand/90 pointer-coarse:h-11"
                onClick={onSubmit}
                disabled={!ready}
              >
                Compare
                <MoveUpRight className="size-3.5" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Compare both products, add a question first if you like</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <ul className="grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-2">
        {compare.for.map((c) => (
          <li
            key={c.callId}
            className="flex min-w-0 items-center gap-1 rounded-xl bg-background py-1 pr-1 pl-3"
          >
            <span className="line-clamp-1 flex-1 text-[13px] font-medium">
              {c.title}
            </span>
            <Button
              type="button"
              variant={"ghost"}
              size={"icon"}
              className="size-7 shrink-0 rounded-full text-muted-foreground hover:text-foreground pointer-coarse:size-11"
              onClick={() => onRemove(c.callId)}
              aria-label={`Remove ${c.title} from comparison`}
            >
              <X className="size-3.5" aria-hidden />
            </Button>
          </li>
        ))}
        {compare.for.length === 1 && (
          <li className="flex min-h-9 items-center justify-center rounded-xl border border-dashed border-input px-3 py-1.5 text-xs text-muted-foreground">
            Pick one more product to compare
          </li>
        )}
      </ul>
    </div>
  );
};
