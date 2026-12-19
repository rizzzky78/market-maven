import { ChatProperties, RefferenceDataSource } from "@/lib/types/ai";
import { ComponentType, ToolDataStore } from "@/lib/types/neon";
import { FC, Fragment } from "react";
import { mapUIState } from "../custom/ui-mapper";
import { ProductSearch } from "./product-search";
import { ProductDetails } from "./product-details";
import { ProductComparison } from "./product-comparison";
import { InsightProductCard } from "./insight-product-card";
import { ProductDetailsInsight } from "./product-details-insight";
import { ComparisonData } from "@/lib/types/product";
import { conversationGridClass, WideView } from "./wide-view";
import { cn } from "@/lib/utils";

interface SharedContentProps {
  type: ComponentType;
  data: ToolDataStore<any, any> | ChatProperties;
}

type ProductSearchData = ToolDataStore<
  { query: string; reffSource: RefferenceDataSource },
  any
>;

type ProductDetailsData = ToolDataStore<
  {
    query: string;
    link?: string;
    callId: string;
    source: "tokopedia" | "global";
  },
  any
>;

type ProductComparisonData = ToolDataStore<
  {
    compare: Array<{
      title: string;
      callId: string;
    }>;
  },
  ComparisonData
>;

/** Read-only replay of a shared chat through the same UI mapper as the app. */
const ChatContent: FC<{ data: ChatProperties }> = ({ data }) => {
  const ui = mapUIState({
    chatId: data.chatId,
    username: data.userId,
    messages: data.messages,
    isSharedPage: true,
  });

  return (
    <>
      {ui.map((component) => (
        <Fragment key={component.id}>{component.display}</Fragment>
      ))}
    </>
  );
};

const ProductSearchContent: FC<{ data: ProductSearchData }> = ({ data }) =>
  data.tool.data.source === "tokopedia" ? (
    <ProductSearch content={data.tool} isSharedContent isFinished />
  ) : (
    <InsightProductCard content={data.tool} isSharedContent />
  );

const ProductDetailsContent: FC<{ data: ProductDetailsData }> = ({ data }) =>
  data.tool.data.source === "tokopedia" ? (
    <ProductDetails content={data.tool} isSharedContent />
  ) : (
    <ProductDetailsInsight content={data.tool} isSharedContent />
  );

const ProductComparisonContent: FC<{ data: ProductComparisonData }> = ({
  data,
}) => <ProductComparison content={data.tool} isSharedContent />;

/** Content of one share record: a whole chat or a single tool view. */
export const SharedContent: FC<SharedContentProps> = ({ type, data }) => {
  const renderContent = () => {
    switch (type) {
      case "public-chat":
        return <ChatContent data={data as ChatProperties} />;

      case "product-search":
        return <ProductSearchContent data={data as ProductSearchData} />;

      case "product-details":
        return <ProductDetailsContent data={data as ProductDetailsData} />;

      case "products-comparison":
        return (
          <ProductComparisonContent data={data as ProductComparisonData} />
        );

      default:
        return null;
    }
  };

  /**
   * Same conversation grid as the chat: prose in the 48rem column, rich
   * views breaking out to 64rem on lg+. Shared content always renders static.
   */
  return (
    <div
      data-testid="shared-content"
      className={cn(
        conversationGridClass,
        "pt-2 pb-16 font-(family-name:--font-satoshi) md:pb-24"
      )}
    >
      {type === "public-chat" ? (
        renderContent()
      ) : (
        <WideView>{renderContent()}</WideView>
      )}
    </div>
  );
};
