"use client";

import { Fragment, memo, useId, useRef, useState } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { ChevronUp, FlaskConical } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FC } from "react";
import { dynamicObjectRender } from "./dynamic-object-render";

interface ProductDetailsProps {
  /** Dynamic product data */
  data: Record<string, any>[];
  /** Query product name */
  query: string;
  /** Product link */
  link?: string;
  /** Call id pf tools */
  callId?: string;
  /** Generation state */
  isGenerating?: boolean;
}

const PureProductDetails: FC<ProductDetailsProps> = ({
  data,
  query,
  link,
  callId,
  isGenerating,
}) => {
  const [open, setOpen] = useState(true);
  const componentId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  useStaggerIn(listRef, {
    selector: ":scope > div > .space-y-1 > *",
    count: open ? data.reduce((sum, item) => sum + Object.keys(item ?? {}).length, 0) : 0,
    channel: "details",
  });

  return (
    <div className="*:text-sm mb-3"
      key={componentId}
    >
      <div className="flex justify-center">
        <div className="flex items-center justify-between bg-secondary text-secondary-foreground py-1 px-1 w-full rounded-2xl">
          <div className="flex items-center mx-3">
            <FlaskConical className={`size-6 text-muted-foreground mr-2 shrink-0 ${
                isGenerating ? "animate-spin" : "animate-none"
              }`}
            />
            <div className="flex flex-col">
              <Link
                href={link || "#"}
                target="_blank"
                rel="noopener noreferrer"
              >
                <h2 className="text-sm font-bold line-clamp-1">
                  {query}
                </h2>
              </Link>
              <p className="text-xs -mt-1 text-muted-foreground">
                Request ID: {callId ?? "no-call-id"}
              </p>
            </div>
          </div>
          <Button
            variant={"ghost"}
            onClick={() => setOpen((prev) => !prev)}
            className="size-10 rounded-full"
            aria-label={open ? "Collapse details" : "Expand details"}
            aria-expanded={open}
          >
            <ChevronUp className={`transition-all ${open ? "rotate-180" : ""}`}
            />
          </Button>
        </div>
      </div>
      {open && (
          <div>
            <div ref={listRef} className="space-y-1 *:text-sm flex flex-wrap">
              {data.map((item, index) => (
                <div
                  key={index}
                  className="border-t pt-1 first:border-t-0 first:pt-0"
                >
                  <div className="w-fit mt-6 mb-2">
                    <div className="flex items-center space-x-2 text-sm font-semibold text-foreground">
                      <p className="font-semibold text-sm">Product:</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {Object.entries(item).map(([key, value]) => (
                      <Fragment key={key}>
                        {dynamicObjectRender(value, key)}
                      </Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
    </div>
  );
};

/**
 * A memoized product details
 */
export const MemoProductDetails = memo(
  PureProductDetails,
  (prevProps, nextProps) =>
    prevProps.data === nextProps.data &&
    prevProps.callId === nextProps.callId &&
    prevProps.isGenerating === nextProps.isGenerating
);
