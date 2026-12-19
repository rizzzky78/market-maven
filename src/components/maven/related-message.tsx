"use client";

import { PartialRelated, RelatedQuery } from "@/lib/agents/schema/related";
import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { ChevronRight, ListEnd, Loader2 } from "lucide-react";
import { FC, ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { ErrorMessage } from "./error-message";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import { useMavenStateController } from "../hooks/maven-state-controller";
import { Skeleton } from "../ui/skeleton";

/** Base card of one related question; the sendable variant adds hover and focus. */
const tileClass =
  "flex min-h-11 w-full items-center gap-3 rounded-2xl bg-muted/60 py-3 pr-3 pl-4 text-left";

/**
 * Label row and card list shared by the streaming and final view. Cards
 * stagger in once per live message, on the `related` channel.
 */
const RelatedGrid: FC<{ pending?: boolean; count: number; children: ReactNode }> = ({
  pending,
  count,
  children,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useStaggerIn(ref, { selector: ":scope > *", count, channel: "related" });

  return (
    <section className="flex w-full flex-col gap-3" aria-label="Related questions">
      <h2 className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
        {pending ? (
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
        ) : (
          <ListEnd className="size-4" aria-hidden />
        )}
        Related
      </h2>
      <div ref={ref} className="flex flex-col gap-1.5">
        {children}
      </div>
    </section>
  );
};

/** Label and query of one related question. */
const TileText: FC<{ label?: string; query?: string }> = ({ label, query }) => (
  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
    <span className="text-sm font-medium text-pretty text-foreground">
      {label}
    </span>
    <span className="text-xs text-pretty text-muted-foreground">{query}</span>
  </span>
);

interface RelatedProps {
  related: RelatedQuery | null;
}

/** Follow-up questions after a reply; a card sends its query. */
export const RelatedMessage: FC<RelatedProps> = ({ related }) => {
  const { submit } = useMavenChat();
  const { isGenerating } = useAppState();
  const { attachment, flush, activeComparison } = useMavenStateController();

  const relatedActionSubmit = useCallback(
    async (query: string) => {
      if (isGenerating) return;

      flush();
      await submit({ textInput: query });
    },
    [flush, isGenerating, submit]
  );

  /** Disabled while a reply streams or a product or comparison is attached. */
  const isButtonDisabled = !!attachment || !!activeComparison || isGenerating;

  const handleSubmit = async (query: string) => {
    if (isButtonDisabled) return;
    await relatedActionSubmit(query);
  };

  const items = related?.items ?? [];

  return (
    <RelatedGrid count={items.length}>
      {items.map((item, index) => (
        <button
          key={index}
          type="button"
          data-testid="related-query"
          onClick={async () => await handleSubmit(item.query)}
          disabled={isButtonDisabled}
          className={`${tileClass} group/related cursor-pointer transition-colors duration-100 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none disabled:cursor-default disabled:opacity-60 disabled:hover:bg-muted/60`}
        >
          <TileText label={item.label} query={item.query} />
          <ChevronRight
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-100 group-hover/related:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden
          />
        </button>
      ))}
    </RelatedGrid>
  );
};

interface StreamRelatedProps {
  content: Streamed<PartialRelated>;
}

export const StreamRelatedMessage: FC<StreamRelatedProps> = ({ content }) => {
  const [data, error, pending] = readStreamed(content);
  const [related, setRelated] = useState<PartialRelated>();

  useEffect(() => {
    if (data) setRelated(data);
  }, [data]);

  if (error)
    return (
      <ErrorMessage
        errorName="Couldn't load related questions"
        reason="The related questions stopped streaming because of a server error."
        raw={{ data }}
      />
    );

  const items = related && Array.isArray(related.items) ? related.items : null;

  return (
    <RelatedGrid pending={pending} count={items?.length ?? 0}>
      {items
        ? items.map((item, index) => (
            <div key={index} className={tileClass} aria-busy={pending}>
              <TileText label={item?.label} query={item?.query} />
            </div>
          ))
        : [0, 1, 2].map((index) => (
            <div key={index} className={tileClass} aria-hidden>
              <span className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-1/2 bg-foreground/10" />
                <Skeleton className="h-3 w-3/4 bg-foreground/10" />
              </span>
            </div>
          ))}
    </RelatedGrid>
  );
};
