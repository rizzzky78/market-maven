"use client";

import { FC, Fragment, memo, useRef } from "react";
import { dynamicObjectRender } from "@/components/maven/dynamic-object-render";
import { useStaggerIn } from "@/lib/motion/live-motion";

interface MemoProps {
  data: Record<string, any>[];
}

/** Comparison sections; in a live reply each new section staggers in once. */
export const PureProductComparison: FC<MemoProps> = ({ data }) => {
  const ref = useRef<HTMLDivElement>(null);
  useStaggerIn(ref, {
    selector: ":scope > div > div > *",
    count: data.reduce((sum, item) => sum + Object.keys(item ?? {}).length, 0),
    channel: "comparison",
  });

  return (
    <div ref={ref} className="space-y-1 *:text-sm flex flex-wrap">
      {data.map((item, index) => (
        <div
          key={index}
          className="border-t pt-1 first:border-t-0 first:pt-0"
        >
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

export const MemoProductComparison = memo(
  PureProductComparison,
  (prevProps, nextProps) => prevProps.data === nextProps.data
);
