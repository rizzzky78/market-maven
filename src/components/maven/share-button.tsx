"use client";

import { FC, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, CopyCheck, Link2, Loader, Share, Share2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "../ui/tooltip";
import useSWRMutation from "swr/mutation";
import { cn } from "@/lib/utils";

interface ShareButtonProps {
  title: string;
  subtitle?: string;
  callId: string;
  disabled?: boolean;
  type:
    | "product-search"
    | "product-details"
    | "products-comparison"
    | "public-chat";
}

async function postRequest(
  url: string,
  { arg }: { arg: { callId: string; type: string } }
) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      componentId: arg.callId,
      componentType: arg.type,
    }),
  }).then((res) => res.json());
}

export const ShareButton: FC<ShareButtonProps> = ({
  title,
  callId,
  type,
  disabled,
  subtitle,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [done, setDone] = useState(false);
  const [link, setLink] = useState("");
  const { trigger, isMutating } = useSWRMutation("/api/share", postRequest);

  const handleActionShare = async () => {
    try {
      const result = await trigger({ callId, type });

      if (result) {
        setDone(true);
        setLink(result.shareUrl);
      }
      console.log("POST Success:", result);
    } catch (err) {
      console.error("POST Error:", err);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <TooltipProvider>
        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={disabled}
                data-testid="share-button"
                aria-label={`Share ${title.toLowerCase()}`}
                className={cn(
                  "size-9 rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 pointer-coarse:size-11",
                  type === "public-chat" && "mr-2"
                )}
              >
                {type === "public-chat" ? (
                  <Share className="size-4" aria-hidden />
                ) : (
                  <Share2 className="mr-0.5 size-4" aria-hidden />
                )}
              </Button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent className="rounded-xl">
            <p className="max-w-sm font-semibold">
              Share this {title}, anyone with link can view
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <DialogContent className="max-w-sm rounded-xl lg:max-w-md">
        <DialogHeader>
          <DialogTitle className="line-clamp-1">
            Share link for {title}
          </DialogTitle>
          <DialogDescription>
            {subtitle && (
              <span className="line-clamp-1 text-muted-foreground">
                {subtitle}
              </span>
            )}
            Anyone with the link will be able to view the content.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          {done ? (
            <div className="grid flex-1 gap-2">
              <Label htmlFor="link" className="sr-only">
                Link
              </Label>
              <Input
                id="link"
                data-testid="share-link"
                defaultValue={link}
                readOnly
                className="h-10 rounded-md text-xs"
              />
            </div>
          ) : (
            <div className="flex h-10 w-full items-center gap-2 rounded-md bg-muted px-3 text-xs text-muted-foreground">
              <Link2 className="size-4 shrink-0" aria-hidden />
              <span>Creates a public, read-only link</span>
            </div>
          )}
          {done ? (
            <Button
              size="icon"
              className="size-10 shrink-0 rounded-md"
              onClick={handleCopy}
              aria-label={isCopied ? "Link copied" : "Copy link"}
            >
              {isCopied ? (
                <CopyCheck className="size-4" aria-hidden />
              ) : (
                <Copy className="size-4" aria-hidden />
              )}
            </Button>
          ) : (
            <Button
              className="h-10 min-w-20 shrink-0 rounded-md bg-brand px-4 text-brand-foreground hover:bg-brand/90"
              onClick={handleActionShare}
              disabled={isMutating}
              data-testid="share-create"
            >
              {isMutating ? (
                <Loader className="size-4 animate-spin" aria-label="Creating link" />
              ) : (
                "Share"
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
