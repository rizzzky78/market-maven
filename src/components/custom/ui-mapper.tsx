import { ReactNode } from "react";
import {
  AIState,
  MessageProperty,
  UIState,
  AvailableTool,
  ExtendedToolResult,
  UserContentMessage,
  ToolResultContentPart,
} from "@/lib/types/ai";
import { AssistantMessage } from "@/components/maven/assistant-message";
import { UserMessage } from "@/components/maven/user-message";
import { Inquiry } from "@/lib/agents/schema/tool-parameters";
import {
  UserInquiry,
  UserInquiryShared,
} from "@/components/maven/user-inquiry";
import { ProductSearch } from "@/components/maven/product-search";
import { ProductDetails } from "@/components/maven/product-details";
import { ProductComparison } from "@/components/maven/product-comparison";
import { ProductRecommendationProps } from "@/lib/types/props";
import {
  RecommendationAction,
  TemplateRecommendationAction,
} from "@/components/maven/recommendation-action";
import { InsightProductCard } from "@/components/maven/insight-product-card";
import { ProductDetailsInsight } from "@/components/maven/product-details-insight";
import { ToolCallCard } from "@/components/maven/tool-call-card";
import { WideView } from "@/components/maven/wide-view";

/**
 * Core message content structure representing different types of content in the system
 */
interface MessageContent {
  type: string;
  text?: string;
  data?: string;
  image?: string;
  toolName?: AvailableTool;
  args?: unknown;
  result?: string;
}

/**
 * Represents a single item in the UI state with a unique identifier and display component
 */
interface UIStateItem {
  id: string;
  display: ReactNode;
}

type UserInquiryResult = ExtendedToolResult<Inquiry, { data: string }>;

/**
 * Generates a unique identifier for UI state items
 * @param baseId - Base identifier string
 * @param index - Numeric index for uniqueness
 * @returns Concatenated unique identifier
 */
const generateUniqueId = (baseId: string, index: number): string =>
  `${baseId}-${index}`;

const handleRecommendator = (
  result: string,
  id: string,
  isSharedPage?: boolean
) => {
  const recommendations: ProductRecommendationProps["content"] =
    JSON.parse(result);
  return {
    id,
    display: (
      <WideView>
        {isSharedPage ? (
          <TemplateRecommendationAction content={recommendations} />
        ) : (
          <RecommendationAction content={recommendations} />
        )}
      </WideView>
    ),
  };
};

/**
 * Handles product search tool results and generates corresponding UI components
 */
const handleProductSearch = (
  result: string,
  id: string,
  isSharedPage?: boolean
): UIStateItem => {
  const searchResult = JSON.parse(result);

  const isTokopedia = searchResult.data.source === "tokopedia";

  return {
    id,
    display: (
      <WideView>
        {isTokopedia ? (
          <ProductSearch
            content={searchResult}
            isFinished
            isSharedContent={isSharedPage}
          />
        ) : (
          <InsightProductCard
            content={searchResult}
            isSharedContent={isSharedPage}
          />
        )}
      </WideView>
    ),
  };
};

/**
 * Handles product details tool results and generates corresponding UI components
 */
const handleGetProductDetails = (
  id: string,
  result: string,
  isSharedPage?: boolean
): UIStateItem => {
  const detailsResult = JSON.parse(result);
  const isTokopedia = detailsResult.source === "tokopedia";
  return {
    id,
    display: (
      <WideView>
        {isTokopedia ? (
          <ProductDetails
            content={detailsResult}
            isSharedContent={isSharedPage}
          />
        ) : (
          <ProductDetailsInsight
            content={detailsResult}
            isSharedContent={isSharedPage}
          />
        )}
      </WideView>
    ),
  };
};

/**
 * Handles product comparison tool results and generates corresponding UI components
 */
const handleProductsComparison = (
  id: string,
  result: string,
  isSharedPage?: boolean
): UIStateItem => {
  const comparisonResult = JSON.parse(result);
  return {
    id,
    display: (
      <WideView>
        <ProductComparison
          content={comparisonResult}
          isSharedContent={isSharedPage}
        />
      </WideView>
    ),
  };
};

/**
 * Handles user inquiry tool results and generates corresponding UI components
 */
const handleInquireUser = (
  id: string,
  result: string,
  isSharedPage?: boolean
): UIStateItem => {
  const inquiryResult: UserInquiryResult = JSON.parse(result);
  return {
    id,
    display: isSharedPage ? (
      <UserInquiryShared inquiry={inquiryResult.args.inquiry} />
    ) : (
      <UserInquiry inquiry={inquiryResult.args.inquiry} />
    ),
  };
};

/**
 * Maps tool results to their corresponding handler functions
 */
const toolResultHandlers: Record<
  AvailableTool,
  (id: string, result: string, isSharedPage?: boolean) => UIStateItem
> = {
  recommendator: (id, result, isSharedPage) =>
    handleRecommendator(result, id, isSharedPage),
  searchProduct: (id, result, isSharedPage) =>
    handleProductSearch(result, id, isSharedPage),
  getProductDetails: (id, result, isSharedPage) =>
    handleGetProductDetails(id, result, isSharedPage),
  productsComparison: (id, result, isSharedPage) =>
    handleProductsComparison(id, result, isSharedPage),
  inquireUser: (id, result, isSharedPage) =>
    handleInquireUser(id, result, isSharedPage),
  // ponytail: the answer and its sources replay from the assistant message
  webResearch: (id) => ({ id, display: null }),
};

/**
 * Processes tool results and returns appropriate UI components
 */
const handleToolResult = (
  toolContent: MessageContent,
  id: string,
  isSharedPage?: boolean
): UIStateItem => {
  const handler =
    toolContent.toolName && toolResultHandlers[toolContent.toolName];
  return handler
    ? handler(id, toolContent.result || "", isSharedPage)
    : { id, display: null };
};

/**
 * Maps different content types to their corresponding UI handlers.
 * `messageId` is the saved message id, passed only where feedback applies.
 */
const contentTypeHandlers: Record<
  string,
  (content: MessageContent, id: string, messageId?: string) => UIStateItem | null
> = {
  text: (content, id, messageId) =>
    content.text
      ? {
          id,
          display: (
            <AssistantMessage content={content.text} messageId={messageId} />
          ),
        }
      : null,
  file: () => null,
  image: () => null,
  "tool-call": (content, id) =>
    content.toolName
      ? {
          id,
          display: (
            <ToolCallCard
              name={content.toolName}
              input={content.args}
              status="done"
            />
          ),
        }
      : null,
  "tool-result": (content, id) => handleToolResult(content, id),
};

/**
 * Processes an array of content items and returns corresponding UI state items
 */
const processContentArray = (
  content: MessageContent[],
  baseId: string,
  defaultHandler: (content: MessageContent, id: string) => UIStateItem | null,
  messageId?: string
): UIState => {
  return content
    .map((item, index) => {
      const id = generateUniqueId(baseId, index);
      const handler = contentTypeHandlers[item.type];
      return handler ? handler(item, id, messageId) : defaultHandler(item, id);
    })
    .filter((item): item is UIStateItem => item !== null);
};

/**
 * Handles different message roles and returns appropriate UI state
 */
const roleHandlers: Record<
  MessageProperty["role"],
  (message: MessageProperty, index: number, isSharedPage?: boolean) => UIState
> = {
  assistant: (message, index, isSharedPage) => {
    /** Shared pages are read-only, so their replies carry no feedback. */
    const messageId = isSharedPage ? undefined : message.id;
    if (!Array.isArray(message.content)) {
      return [
        {
          id: generateUniqueId(message.id, index),
          display: (
            <AssistantMessage
              content={message.content as string}
              messageId={messageId}
            />
          ),
        },
      ];
    }
    return processContentArray(
      message.content as MessageContent[],
      message.id,
      (content, id) => ({
        id,
        display: <AssistantMessage content={content as unknown as string} />,
      }),
      messageId
    );
  },

  user: (message, index) => {
    if (!Array.isArray(message.content)) {
      const userContent: UserContentMessage = JSON.parse(message.content);
      return [
        { id: message.id, display: <UserMessage content={userContent} /> },
      ];
    }
    return processContentArray(
      message.content as MessageContent[],
      message.id,
      (content, id) => {
        const userContent: UserContentMessage = content as unknown as UserContentMessage;
        return { id, display: <UserMessage content={userContent} /> };
      }
    );
  },

  tool: (message, index, isSharedPage) => {
    if (!Array.isArray(message.content)) return [];
    const toolContent = message.content as ToolResultContentPart[];
    const handler =
      toolContent[0].toolName &&
      toolResultHandlers[toolContent[0].toolName as AvailableTool];
    return handler
      ? [handler(message.id, toolContent[0].result as string, isSharedPage)]
      : [];
  },

  system: () => [],
};

/**
 * Main function to map AI state to UI state
 * @param state - Current AI state
 * @returns Array of UI state items
 */
export const mapUIState = (state: AIState): UIState => {
  const messages = Array.isArray(state.messages) ? state.messages : [];
  return messages.flatMap((message, index) =>
    roleHandlers[message.role](message, index, state.isSharedPage)
  );
};
