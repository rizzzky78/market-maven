"use client";

import { FC, useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, Search, Sparkles } from "lucide-react";
import { DeepPartial } from "ai";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { ProductsRecommendation } from "@/lib/agents/schema/product";
import { ErrorMessage } from "@/components/maven/error-message";
import { ProductRecommendationProps } from "@/lib/types/props";
import {
  PendingStatus,
  ToolFootnote,
  ToolHeader,
} from "@/components/maven/tool-tile";
import {
  recommendationGridClass,
  recommendationTileClass,
} from "@/components/maven/recommendation-skeleton";
import { cn } from "@/lib/utils";

type Recommendation = DeepPartial<ProductsRecommendation["recommendations"][number]>;

const TileBody: FC<{ item: Recommendation; action: boolean }> = ({
  item,
  action,
}) => (
  <>
    <div className="flex items-center gap-2">
      <span className="shrink-0 rounded-full bg-foreground/5 px-2.5 py-0.5 text-xs font-medium">
        {item.brand || "-"}
      </span>
      <span className="min-w-0 truncate text-xs text-muted-foreground">
        {item.productModel}
      </span>
    </div>
    <p className="line-clamp-2 text-[15px] font-medium">{item.name}</p>
    {item.reason && (
      <p className="line-clamp-3 text-[13px] text-muted-foreground">
        {item.reason}
      </p>
    )}
    {action && (
      <span className="mt-auto flex items-center gap-1.5 pt-2 text-[13px] font-medium">
        <Search className="size-3.5 text-muted-foreground" aria-hidden />
        Search for this
        <ChevronRight
          className="ml-auto size-4 text-muted-foreground transition-transform duration-100 group-hover:translate-x-0.5 motion-reduce:transition-none"
          aria-hidden
        />
      </span>
    )}
  </>
);

interface RecommendationViewProps {
  items: Recommendation[];
  sources?: { url?: string; title?: string }[];
  /** Searches for the picked product; without it the tiles are read-only. */
  onPick?: (name: string) => void;
  disabled?: boolean;
  pending?: boolean;
}

/**
 * Recommendations as result cards. In a chat each card is one button that
 * searches for its product; on shared pages the cards are read-only. Shared by the
 * streaming, final and shared views.
 */
const RecommendationView: FC<RecommendationViewProps> = ({
  items,
  sources,
  onPick,
  disabled,
  pending,
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  useStaggerIn(listRef, {
    selector: ":scope > [data-item]",
    count: items.length,
    channel: "recommendations",
  });

  const links = (sources ?? []).filter((source) => source.url);

  return (
    <section className="flex w-full flex-col gap-3" aria-label="Recommendations">
      <ToolHeader
        icon={Sparkles}
        label="Recommended by Maven"
        title={onPick || pending ? "Pick one to search for it" : "Recommended products"}
        actions={pending ? <PendingStatus /> : undefined}
      />
      <div ref={listRef} className={recommendationGridClass}>
        {items.map((item, index) =>
          onPick ? (
            <button
              key={`${item.name}-${index}`}
              data-item
              type="button"
              onClick={() => item.name && onPick(item.name)}
              disabled={disabled || !item.name}
              className={cn(
                recommendationTileClass,
                "group transition-colors duration-100 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
              )}
            >
              <TileBody item={item} action />
            </button>
          ) : (
            <div
              key={`${item.name}-${index}`}
              data-item
              className={recommendationTileClass}
            >
              <TileBody item={item} action={false} />
            </div>
          )
        )}
      </div>
      {links.length > 0 && (
        <ToolFootnote>
          Based on{" "}
          {links.map((source, index) => (
            <span key={source.url}>
              {index > 0 && ", "}
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-sm underline underline-offset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {source.title || "Source"}
              </a>
            </span>
          ))}
        </ToolFootnote>
      )}
    </section>
  );
};

export const RecommendationAction: FC<ProductRecommendationProps> = ({
  content,
}) => {
  const { submit } = useMavenChat();
  const { isGenerating } = useAppState();
  const { attachment, activeComparison, flush } = useMavenStateController();

  const search = useCallback(
    async (query: string) => {
      if (isGenerating) return;
      flush();
      await submit({ textInput: `Search for ${query}` });
    },
    [flush, isGenerating, submit]
  );

  return (
    <RecommendationView
      key={content.data.callId}
      items={content.data.recommendations}
      sources={content.data.sources}
      onPick={search}
      disabled={Boolean(attachment) || Boolean(activeComparison) || isGenerating}
    />
  );
};

/** Read-only recommendations of a shared chat. */
export const TemplateRecommendationAction: FC<ProductRecommendationProps> = ({
  content,
}) => (
  <RecommendationView
    key={content.data.callId}
    items={content.data.recommendations}
    sources={content.data.sources}
  />
);

interface StreamRecommendationActionProps {
  callId: string;
  content: Streamed<DeepPartial<ProductsRecommendation>>;
}

export const StreamRecommendationAction: FC<
  StreamRecommendationActionProps
> = ({ callId, content }) => {
  const [raw, error, pending] = readStreamed(content);
  const [data, setData] = useState<DeepPartial<ProductsRecommendation>>();

  useEffect(() => {
    if (raw) setData(raw);
  }, [raw]);

  if (error) {
    return (
      <ErrorMessage
        errorName="Stream Object Parsing Operation Failed"
        reason="There was an error while parsing the streamable-value input."
        raw={{ trace: raw }}
      />
    );
  }

  const items = Array.isArray(data?.recommendations)
    ? data.recommendations.filter((item): item is Recommendation => !!item)
    : [];

  return (
    <RecommendationView
      key={callId}
      items={items}
      pending={pending}
    />
  );
};
