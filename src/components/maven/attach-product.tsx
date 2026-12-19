"use client";

import { Button } from "../ui/button";
import { MoveUpRight, Package, X } from "lucide-react";
import { FC } from "react";
import { BaseProduct } from "@/lib/types/ai";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "../ui/tooltip";

interface BadgeProps {
  attach: BaseProduct;
  onRemove: () => void;
  onSubmit: () => Promise<void>;
}

/**
 * Product attached to the next message, shown as a compact tile on top of
 * the composer, concentric with its 24px radius.
 */
export const AttachProductBadge: FC<BadgeProps> = ({
  attach,
  onRemove,
  onSubmit,
}) => {
  return (
    <div className="flex animate-in items-center gap-3 rounded-2xl bg-muted py-1.5 pr-1.5 pl-2 duration-200 fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-muted-foreground">
        <Package className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">Asking about</p>
        <p className="line-clamp-1 text-sm font-medium">{attach.title}</p>
      </div>
      <TooltipProvider>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={"secondary"}
              size={"sm"}
              className="h-8 shrink-0 gap-1 rounded-full bg-background px-3 hover:bg-background/70 pointer-coarse:h-11"
              onClick={onSubmit}
            >
              Get details
              <MoveUpRight className="size-3.5" aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Get product details, add a question first if you like</p>
          </TooltipContent>
        </Tooltip>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={"ghost"}
              size={"icon"}
              className="size-8 shrink-0 rounded-full text-muted-foreground hover:bg-background hover:text-foreground pointer-coarse:size-11"
              onClick={onRemove}
              aria-label="Remove attached product"
            >
              <X className="size-4" aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Remove product</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};
