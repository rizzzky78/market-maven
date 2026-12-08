"use client";

import { FC, Fragment, memo, useRef } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { dynamicObjectRender } from "./dynamic-object-render";

interface MemoProps {
  data: Record<string, any>[];
}

/** Product fields; in a live reply each new field staggers in once. */
export const PureProductDetailsInsight: FC<MemoProps> = ({ data }) => {
  const ref = useRef<HTMLDivElement>(null);
  useStaggerIn(ref, {
    selector: ":scope > div > .space-y-1 > *",
    count: data.reduce((sum, item) => sum + Object.keys(item ?? {}).length, 0),
    channel: "details-insight",
  });

  return (
    <div ref={ref} className="w-full space-y-1 *:text-sm flex flex-wrap">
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
              <Fragment key={key}>{dynamicObjectRender(value, key)}</Fragment>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export const MemoProductDetailsInsight = memo(
  PureProductDetailsInsight,
  (prevProps, nextProps) => prevProps.data === nextProps.data
);
