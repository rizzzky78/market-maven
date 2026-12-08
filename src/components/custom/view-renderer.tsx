"use client";

import { FC } from "react";
import {
  MavenUIMessage,
  Streamed,
  ToolCallInfo,
  ViewNode,
} from "@/lib/types/ai";
import {
  AssistantMessage,
  StreamAssistantMessage,
} from "@/components/maven/assistant-message";
import { ErrorMessage } from "@/components/maven/error-message";
import { StreamExtendedMessage } from "@/components/maven/extended-message";
import { InsightProductCard } from "@/components/maven/insight-product-card";
import { InsightProductCardSkeleton } from "@/components/maven/insight-product-card-skeleton";
import { ProductComparison } from "@/components/maven/product-comparison";
import { ProductDetails } from "@/components/maven/product-details";
import { ProductDetailsInsight } from "@/components/maven/product-details-insight";
import { ProductSearch } from "@/components/maven/product-search";
import { QueryEnhancement } from "@/components/maven/query-enhancement";
import { QueryEnhancementSkeleton } from "@/components/maven/query-enhancement-skeleton";
import { QueryValidation } from "@/components/maven/query-validation";
import { QueryValidationSkeleton } from "@/components/maven/query-validation-skeleton";
import {
  RecommendationAction,
  StreamRecommendationAction,
} from "@/components/maven/recommendation-action";
import { RecommendationSkeleton } from "@/components/maven/recommendation-skeleton";
import {
  RelatedMessage,
  StreamRelatedMessage,
} from "@/components/maven/related-message";
import { LoadingText } from "@/components/maven/shining-glass";
import { StreamProductComparison } from "@/components/maven/stream-product-comparison";
import { StreamProductDetails } from "@/components/maven/stream-product-details";
import { StreamProductDetailsInsight } from "@/components/maven/stream-product-details-insight";
import { StreamProductSearch } from "@/components/maven/stream-product-search";
import { UserInquiry } from "@/components/maven/user-inquiry";
import { InquirySkeleton } from "@/components/maven/user-inquiry-skeleton";
import { UserMessage } from "@/components/maven/user-message";
import { ToolCallCard } from "@/components/maven/tool-call-card";
import { WIDE_VIEWS, WideView } from "@/components/maven/wide-view";
import { LiveMotion } from "@/lib/motion/live-motion";

/**
 * Components the server may render into a reply, by the name it uses in
 * `ui()` (see `src/app/server/stream-ui.ts`).
 */
export const viewRegistry = {
  AssistantMessage,
  StreamAssistantMessage,
  ErrorMessage,
  StreamExtendedMessage,
  InsightProductCard,
  InsightProductCardSkeleton,
  ProductComparison,
  ProductDetails,
  ProductDetailsInsight,
  ProductSearch,
  QueryEnhancement,
  QueryEnhancementSkeleton,
  QueryValidation,
  QueryValidationSkeleton,
  RecommendationAction,
  StreamRecommendationAction,
  RecommendationSkeleton,
  RelatedMessage,
  StreamRelatedMessage,
  LoadingText,
  StreamProductComparison,
  StreamProductDetails,
  StreamProductDetailsInsight,
  StreamProductSearch,
  UserInquiry,
  InquirySkeleton,
};

type StreamRef = { $stream: string };

const isStreamRef = (value: unknown): value is StreamRef =>
  typeof value === "object" && value !== null && "$stream" in value;

/**
 * Renders one streamed reply: the tool call it ran, then its latest view with
 * the streamed values. Rich views break out wide; the final text view gets
 * the saved message id once the server reports it, for feedback.
 */
const AssistantView: FC<{ message: MavenUIMessage }> = ({ message }) => {
  const streams = new Map<string, Streamed<unknown>>();
  const tools: ToolCallInfo[] = [];
  let nodes: ViewNode[] = [];
  let savedId: string | undefined;

  for (const part of message.parts) {
    if (part.type === "data-stream" && part.id) streams.set(part.id, part.data);
    if (part.type === "data-tool") tools.push(part.data);
    if (part.type === "data-view") nodes = part.data;
    if (part.type === "data-saved") savedId = part.data.messageId;
  }

  const views = nodes.map(({ component, props }, index) => {
    const Component = viewRegistry[
      component as keyof typeof viewRegistry
    ] as FC<Record<string, unknown>> | undefined;
    if (!Component) return null;

    const resolved = Object.fromEntries(
      Object.entries(props).map(([key, value]) => [
        key,
        isStreamRef(value)
          ? (streams.get(value.$stream) ?? { status: "streaming" })
          : value,
      ])
    );

    if (component === "AssistantMessage" && savedId) {
      resolved.messageId = savedId;
    }

    const key = `${component}-${index}`;
    return WIDE_VIEWS.has(component) ? (
      <WideView key={key}>
        <Component {...resolved} />
      </WideView>
    ) : (
      <Component key={key} {...resolved} />
    );
  });

  return (
    <>
      {tools.map((tool, index) => (
        <ToolCallCard key={index} {...tool} />
      ))}
      {views}
    </>
  );
};

/**
 * Renders the messages streamed by `useChat` in this session. Each one is
 * live content, so its parts animate in (see `LiveMotion`).
 */
export const LiveMessages: FC<{ messages: MavenUIMessage[] }> = ({
  messages,
}) =>
  messages.map((message) => (
    <LiveMotion key={message.id}>
      {message.role === "user" ? (
        message.parts.map((part, index) =>
          part.type === "data-user" ? (
            <UserMessage key={index} content={part.data} />
          ) : null
        )
      ) : (
        <AssistantView message={message} />
      )}
    </LiveMotion>
  ));
