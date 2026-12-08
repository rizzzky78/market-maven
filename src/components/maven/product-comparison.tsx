"use client";

import { Columns2, Info, Quote, Table, TextQuote } from "lucide-react";
import { useEffect, useState, type FC } from "react";
import { MemoProductComparison } from "./memo-product-comparison";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import type { ProductsComparisonProps } from "@/lib/types/props";
import { ShareButton } from "./share-button";
import { ScrollArea } from "../ui/scroll-area";
import { ProductComparisonSkeleton } from "./product-comparison-skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Markdown } from "./markdown";

export const ProductComparison: FC<ProductsComparisonProps> = ({
  content,
  isSharedContent,
}) => {
  const {
    args: { compare },
    data: {
      callId,
      object: { userIntent, comparison, markdownTable },
    },
  } = content;

  const { isGenerating } = useAppState();
  const [mounted, setMounted] = useState(false);

  const [one, two] = compare;

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <ProductComparisonSkeleton />;

  return (
    <div className="w-full mb-8">
      <div className="absolute ml-4 -mt-4 z-10">
        <div className="rounded-full border bg-background text-muted-foreground py-1 pl-2 pr-3 flex items-center">
          <Columns2 className="size-4 mr-1 text-muted-foreground" />
          <p className="text-xs font-semibold">
            Product Comparison by
            <span className="ml-1 text-foreground">
              Maven
            </span>
          </p>
        </div>
      </div>
      <div className="w-full py-1 border px-4 pt-4 pb-4 rounded-2xl">
        <div className="flex flex-col">
          <div className="flex flex-col py-5 px-5">
            <div className="flex flex-row space-x-3 items-center">
              <div className="size-7 border-b border-r" />
              <div className="text-sm font-light text-muted-foreground">
                <h4>Comparison</h4>
              </div>
            </div>
            <div className="z-5 py-6 *:line-clamp-1 text-4xl w-full flex flex-col space-y-1 text-foreground">
              <p>{one.title}</p>
              <p>
                {two.title}
              </p>
            </div>
            <div className="-mt-10 w-full flex justify-end">
              <div className="flex flex-col">
                <div className="flex flex-row">
                  <div className="size-7 border-b border-r" />
                  <div className="size-7 border-b" />
                </div>
                <div className="size-7 border-r" />
              </div>
            </div>
            {userIntent && (
                <div className="text-md py-4 rounded-full flex items-start space-x-3">
                  <div>
                    <Quote className="size-5 mt-0.5 text-muted-foreground" />
                  </div>
                  <p className="line-clamp-2 text-foreground/80">
                    {userIntent}
                  </p>
                </div>
              )}
          </div>
          <div className="transition-all duration-500 border-y border-muted w-full py-3 px-2 lg:px-4 mt-4 mb-3 flex items-center justify-between">
            <div className="flex items-start space-x-2">
              <div>
                <Info className="size-4 shrink-0 text-muted-foreground" />
              </div>
              <p className="text-xs pr-2">
                Maven is not affiliated with the relevant online marketplace,
                the displayed results may not match the user&apos;s intent.
              </p>
            </div>
            <div>
              <ShareButton
                title={"Product Comparison"}
                subtitle={"Product Comparison"}
                type={"products-comparison"}
                callId={callId}
                disabled={isSharedContent || isGenerating}
              />
            </div>
          </div>
        </div>

        <div>
          <Tabs defaultValue="object">
            <div className="w-full flex justify-end">
              <TabsList className="rounded-full h-[38px]">
                <TabsTrigger
                  value="object"
                  className="size-8 flex items-center justify-center rounded-full"
                >
                  <TextQuote className="size-4 shrink-0" />
                </TabsTrigger>
                <TabsTrigger
                  value="table"
                  className="size-8 flex items-center justify-center rounded-full"
                >
                  <Table className="size-4 shrink-0" />
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="object">
              <ScrollArea className="h-[500px]">
                <MemoProductComparison data={[comparison]} />
              </ScrollArea>
            </TabsContent>
            <TabsContent value="table">
              <ScrollArea className="pr-4 h-[500px] w-full">
                <Markdown className="selection:bg-brand/20">
                  {markdownTable ?? "ERROR - CONTENT NOT EXIST"}
                </Markdown>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </div>
        <div className="mt-3 -mb-1 flex items-center justify-center">
          <div>
            <Info className="size-4 mr-1 text-muted-foreground" />
          </div>
          <p className="text-xs">
            Maven can make mistakes. Always check important info.
          </p>
        </div>
      </div>
    </div>
  );
};
