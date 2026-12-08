"use client";

import { FC, useCallback, useEffect, useRef, useState } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { RotateCwSquare, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { DeepPartial } from "ai";
import { ProductsRecommendation } from "@/lib/agents/schema/product";
import { ErrorMessage } from "@/components/maven/error-message";
import { ProductRecommendationProps } from "@/lib/types/props";

/** Web pages the recommendations were grounded on. */
const RecommendationSources: FC<{
  sources?: { url: string; title?: string }[];
}> = ({ sources }) => {
  if (!sources?.length) return null;

  return (
    <div className="mt-4 ml-2 text-xs text-muted-foreground">
      <p className="mb-1 font-semibold text-foreground">Based on</p>
      <ul className="flex flex-wrap gap-x-3 gap-y-1">
        {sources.map((source, index) => (
          <li key={source.url}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              {index + 1}. {source.title || "Source"}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const RecommendationAction: FC<ProductRecommendationProps> = ({
  content,
}) => {
  const { submit } = useMavenChat();
  const { isGenerating } = useAppState();
  const { attachment, activeComparison, flush } = useMavenStateController();

  const actionSubmit = useCallback(
    async (query: string) => {
      if (isGenerating) return;

      flush();
      await submit({ textInput: `Search for ${query}` });
    },
    [flush, isGenerating, submit]
  );

  const isButtonDisabled = attachment
    ? true
    : activeComparison
    ? true
    : isGenerating;

  const listRef = useRef<HTMLDivElement>(null);
  useStaggerIn(listRef, {
    selector: ":scope > [data-item]",
    count: content.data.recommendations.length,
    channel: "recommendations",
  });

  return (
    <div key={content.data.callId}>
      <div className="w-full border rounded-2xl py-1 mt-6 -mb-6">
        <div className="absolute ml-5 -mt-4">
          <div className="rounded-full border bg-background text-muted-foreground py-1 pl-2 pr-3 flex items-center">
            <RotateCwSquare className="size-4 mr-1 text-muted-foreground" />
            <p className="text-xs font-semibold">Recommendations</p>
          </div>
        </div>
        <div className="p-4 mt-3 -mb-1">
          <div className="flex items-center ml-2 mb-4 text-foreground">
            <Search className="w-4 h-4 mr-2" />
            <p className="text-sm font-semibold">
              Quick Search
              <span className="ml-2 font-normal text-muted-foreground">
                (tap to append query search)
              </span>
            </p>
          </div>

          <div
            ref={listRef}
            className="grid grid-cols-1 gap-2 sm:grid-cols-1 md:grid-cols-1 lg:grid-cols-2"
          >
            {content.data.recommendations.map((item) => (
              <div key={item.name} data-item>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto w-full flex flex-col rounded-xl border bg-background items-start p-2 text-left whitespace-normal shadow-none hover:bg-accent transition-colors"
                  onClick={async () => await actionSubmit(item.name)}
                  disabled={isButtonDisabled}
                >
                  <div className="flex items-center">
                    <div className="flex p-2 shrink-0 rounded-lg bg-muted items-center justify-center text-xs font-medium size-14 md:size-16">
                      <p>{item.brand}</p>
                    </div>
                    <div className="ml-3 flex flex-col">
                      <p className="text-sm font-medium w-full line-clamp-2">
                        {item.name}
                      </p>
                      <p className="text-xs font-normal text-muted-foreground">
                        Model: {item.productModel}
                      </p>
                      {item.reason && (
                        <p className="mt-1 text-xs font-normal text-muted-foreground line-clamp-3">
                          {item.reason}
                        </p>
                      )}
                    </div>
                  </div>
                </Button>
              </div>
            ))}
          </div>
          <RecommendationSources sources={content.data.sources} />
        </div>
      </div>
    </div>
  );
};

export const TemplateRecommendationAction: FC<ProductRecommendationProps> = ({
  content,
}) => {
  return (
    <div key={content.data.callId}>
      <div className="w-full border rounded-2xl py-1 mt-6">
        <div className="absolute ml-5 -mt-4">
          <div className="rounded-full border bg-background text-muted-foreground py-1 pl-2 pr-3 flex items-center">
            <RotateCwSquare className="size-4 mr-1 text-muted-foreground" />
            <p className="text-xs font-semibold">Recommendations</p>
          </div>
        </div>
        <div className="p-4 mt-3 -mb-1">
          <div className="flex items-center ml-2 mb-4 text-foreground">
            <Search className="w-4 h-4 mr-2" />
            <p className="text-sm font-semibold">
              Quick Search
              <span className="ml-2 font-normal text-muted-foreground">
                (tap to append query search)
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-1 md:grid-cols-1 lg:grid-cols-2">
            {content.data.recommendations.map((item) => (
              <div key={item.name}>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto w-full flex flex-col rounded-xl border bg-background items-start p-2 text-left whitespace-normal shadow-none hover:bg-accent transition-colors"
                  disabled
                >
                  <div className="flex items-center">
                    <div className="flex p-2 shrink-0 rounded-lg bg-muted items-center justify-center text-xs font-medium size-14 md:size-16">
                      <p>{item.brand}</p>
                    </div>
                    <div className="ml-3 flex flex-col">
                      <p className="text-sm font-medium w-full line-clamp-2">
                        {item.name}
                      </p>
                      <p className="text-xs font-normal text-muted-foreground">
                        Model: {item.productModel}
                      </p>
                      {item.reason && (
                        <p className="mt-1 text-xs font-normal text-muted-foreground line-clamp-3">
                          {item.reason}
                        </p>
                      )}
                    </div>
                  </div>
                </Button>
              </div>
            ))}
          </div>
          <RecommendationSources sources={content.data.sources} />
        </div>
      </div>
    </div>
  );
};

interface StreamRecommendationActionProps {
  callId: string;
  content: Streamed<DeepPartial<ProductsRecommendation>>;
}

export const StreamRecommendationAction: FC<
  StreamRecommendationActionProps
> = ({ callId, content }) => {
  const [raw, error, pending] = readStreamed(content);
  const [data, setData] = useState<DeepPartial<ProductsRecommendation>>();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (raw) setData(raw);
  }, [raw]);

  const items = Array.isArray(data?.recommendations) ? data.recommendations : [];
  useStaggerIn(listRef, {
    selector: ":scope > [data-item]",
    count: items.length,
    channel: "recommendations",
  });

  if (error) {
    return (
      <ErrorMessage
        errorName="Stream Object Parsing Operation Failed"
        reason="There was an error while parsing the streamable-value input."
        raw={{ trace: raw }}
      />
    );
  }

  return (
    <div>
      <div key={callId}>
        <div className="w-full border rounded-2xl py-1 my-6">
          <div className="absolute ml-5 -mt-4">
            <div className="rounded-full border bg-background text-muted-foreground py-1 pl-2 pr-3 flex items-center">
              <RotateCwSquare className="size-4 mr-1 text-muted-foreground" />
              <p className="text-xs font-semibold">Recommendations</p>
            </div>
          </div>
          <div className="p-4 mt-3 -mb-1">
            <div className="flex items-center ml-2 mb-4 text-foreground">
              <Search className="w-4 h-4 mr-2" />
              <p className="text-sm font-semibold">
                Quick Search
                <span className="ml-2 font-normal text-muted-foreground">
                  (tap to append query search)
                </span>
              </p>
            </div>

            <div
              ref={listRef}
              className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2"
            >
              {items.map((item, index) => (
                  <div key={index} data-item>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-auto w-full flex flex-col rounded-xl border bg-background items-start p-2 text-left whitespace-normal shadow-none hover:bg-accent transition-colors"
                      disabled={pending}
                    >
                      <div className="flex items-center">
                        <div className="flex p-2 shrink-0 rounded-lg bg-muted items-center justify-center text-xs font-medium size-14 md:size-16">
                          <p>{item?.brand || "-"}</p>
                        </div>
                        <div className="ml-3 flex flex-col">
                          <p className="text-sm font-medium w-full line-clamp-2">
                            {item?.name}
                          </p>
                          <p className="text-xs font-normal text-muted-foreground">
                            Model: {item?.productModel || "-"}
                          </p>
                          {item?.reason && (
                            <p className="mt-1 text-xs font-normal text-muted-foreground line-clamp-3">
                              {item.reason}
                            </p>
                          )}
                        </div>
                      </div>
                    </Button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
