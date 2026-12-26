import { Fragment, ReactNode } from "react";
import {
  AIState,
  MessageProperty,
  UIState,
  AvailableTool,
  ExtendedToolResult,
  UserContentMessage,
  ToolResultContentPart,
  ToolCallInfo,
} from "@/lib/types/ai";
import { AssistantMessage } from "@/components/maven/assistant-message";
import { UserMessage } from "@/components/maven/user-message";
import { Inquiry } from "@/lib/agents/schema/tool-parameters";
import {
  UserInquiry,
  UserInquiryReadOnly,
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
import { AssistantTurn } from "@/components/maven/assistant-turn";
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
  const isTokopedia = detailsResult.data.source === "tokopedia";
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
  isSharedPage?: boolean,
  answered?: boolean
): UIStateItem => {
  const inquiryResult: UserInquiryResult = JSON.parse(result);
  const { inquiry } = inquiryResult.args;
  return {
    id,
    display:
      isSharedPage || answered ? (
        <UserInquiryReadOnly inquiry={inquiry} answered={!!answered} />
      ) : (
        <UserInquiry inquiry={inquiry} />
      ),
  };
};

/**
 * Maps tool results to their corresponding handler functions
 */
const toolResultHandlers: Record<
  AvailableTool,
  (id: string, result: string, isSharedPage?: boolean, answered?: boolean) => UIStateItem
> = {
  recommendator: (id, result, isSharedPage) =>
    handleRecommendator(result, id, isSharedPage),
  searchProduct: (id, result, isSharedPage) =>
    handleProductSearch(result, id, isSharedPage),
  getProductDetails: (id, result, isSharedPage) =>
    handleGetProductDetails(id, result, isSharedPage),
  productsComparison: (id, result, isSharedPage) =>
    handleProductsComparison(id, result, isSharedPage),
  inquireUser: (id, result, isSharedPage, answered) =>
    handleInquireUser(id, result, isSharedPage, answered),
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
  /** Tool calls become the steps of their turn, see `mapUIState`. */
  "tool-call": () => null,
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
  (
    message: MessageProperty,
    index: number,
    isSharedPage?: boolean,
    answered?: boolean
  ) => UIState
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

  /** `answered`: a user message follows, so an inquiry here is settled. */
  tool: (message, index, isSharedPage, answered) => {
    if (!Array.isArray(message.content)) return [];
    const toolContent = message.content as ToolResultContentPart[];
    const handler =
      toolContent[0].toolName &&
      toolResultHandlers[toolContent[0].toolName as AvailableTool];
    return handler
      ? [handler(message.id, toolContent[0].result as string, isSharedPage, answered)]
      : [];
  },

  system: () => [],
};

/** Tool calls of a saved assistant message, as settled steps. */
const toolSteps = (message: MessageProperty): ToolCallInfo[] =>
  Array.isArray(message.content)
    ? (message.content as MessageContent[]).flatMap((part) =>
        part.type === "tool-call" && part.toolName
          ? [{ name: part.toolName, input: part.args, status: "done" as const }]
          : []
      )
    : [];

/**
 * Maps the saved AI state to UI state. Consecutive assistant and tool
 * messages form one assistant turn (avatar, tool steps, then their views
 * and prose); user messages stand alone between turns.
 */
export const mapUIState = (state: AIState): UIState => {
  const messages = Array.isArray(state.messages) ? state.messages : [];
  const ui: UIState = [];
  let turn: { id: string; steps: ToolCallInfo[]; blocks: UIState } | null =
    null;
  const lastUserIndex = messages.findLastIndex((message) => message.role === "user");

  const closeTurn = () => {
    if (turn && (turn.steps.length > 0 || turn.blocks.length > 0)) {
      ui.push({
        id: turn.id,
        display: (
          <AssistantTurn steps={turn.steps}>
            {turn.blocks.map((block) => (
              <Fragment key={block.id}>{block.display}</Fragment>
            ))}
          </AssistantTurn>
        ),
      });
    }
    turn = null;
  };

  messages.forEach((message, index) => {
    const items = roleHandlers[message.role](
      message,
      index,
      state.isSharedPage,
      index < lastUserIndex
    );
    if (message.role !== "assistant" && message.role !== "tool") {
      closeTurn();
      ui.push(...items);
      return;
    }
    turn ??= { id: message.id, steps: [], blocks: [] };
    turn.steps.push(...toolSteps(message));
    turn.blocks.push(...items.filter((item) => item.display != null));
  });
  closeTurn();

  return ui;
};
