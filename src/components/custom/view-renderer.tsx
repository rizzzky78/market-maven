"use client";

import { FC, ReactNode } from "react";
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
import { AssistantTurn } from "@/components/maven/assistant-turn";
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

/**
 * Sub-step views of a tool (query validation and enhancement of a product
 * search). They join the turn's steps instead of its blocks; a skeleton
 * keeps the steps open while it loads.
 */
const STEP_VIEWS = new Set([
  "QueryValidation",
  "QueryValidationSkeleton",
  "QueryEnhancement",
  "QueryEnhancementSkeleton",
]);

type StreamRef = { $stream: string };

const isStreamRef = (value: unknown): value is StreamRef =>
  typeof value === "object" && value !== null && "$stream" in value;

/**
 * Renders one streamed reply as an assistant turn: its tool steps, then its
 * latest views with the streamed values. Rich views break out wide; the final
 * text view gets the saved message id once the server reports it, for
 * feedback.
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

  const stepViews: ReactNode[] = [];
  const views: ReactNode[] = [];

  nodes.forEach(({ component, props }, index) => {
    const Component = viewRegistry[
      component as keyof typeof viewRegistry
    ] as FC<Record<string, unknown>> | undefined;
    if (!Component) return;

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
    if (STEP_VIEWS.has(component)) {
      stepViews.push(<Component key={key} {...resolved} />);
    } else if (WIDE_VIEWS.has(component)) {
      views.push(
        <WideView key={key}>
          <Component {...resolved} />
        </WideView>
      );
    } else {
      views.push(<Component key={key} {...resolved} />);
    }
  });

  return (
    <AssistantTurn
      steps={tools}
      stepViews={stepViews}
      stepsPending={nodes.some(
        ({ component }) =>
          STEP_VIEWS.has(component) && component.endsWith("Skeleton")
      )}
    >
      {views}
    </AssistantTurn>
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
