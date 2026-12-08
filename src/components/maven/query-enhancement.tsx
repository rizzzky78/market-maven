"use client";

import { ChevronUp, MoveRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { type FC, useEffect, useRef, useState } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import type { LanguageModelUsage } from "ai";
import type { QueryEnhancedData } from "@/lib/types/subtools";
import { Button } from "@/components/ui/button";
import { QueryEnhancementSkeleton } from "@/components/maven/query-enhancement-skeleton";
import { HoverCardUsage } from "./hover-card-usage";

export interface QueryEnhancementProps {
  data: QueryEnhancedData;
  usage?: LanguageModelUsage;
}

export const QueryEnhancement: FC<QueryEnhancementProps> = ({
  data,
  usage,
}) => {
  const {
    original_query,
    enhanced_query,
    enhancement_type,
    confidence_score,
    reasoning,
  } = data;

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  const formatLabel = (str: string) => {
    return str
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  /** In a live reply the view's sections rise in once, also across its stream and final view. */
  const enterRef = useRef<HTMLDivElement>(null);
  useStaggerIn(enterRef, {
    selector: ":scope > *",
    count: mounted ? 1 : 0,
    channel: "enhancement",
  });

  if (!mounted) return <QueryEnhancementSkeleton />;

    return (
    <div ref={enterRef} className="w-full flex justify-start">
      <div className="w-[90%] md:w-full">
        <div>
          <Card className="w-full md:w-[448px] bg-muted rounded-xl overflow-hidden">
            <CardHeader className="pl-4 pr-2 py-[7px] w-full">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div>
                    <Sparkles className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <h3 className="text-xs">
                    Query Enhancement
                  </h3>
                </div>
                <div className="flex items-center space-x-2">
                  <div>
                    <Badge
                      variant={"outline"}
                      className="text-xs px-3 py-1 rounded-full font-normal"
                    >
                      {formatLabel(enhancement_type)}
                    </Badge>
                  </div>
                  <div>
                    <Button
                      variant={"ghost"}
                      size={"icon"}
                      onClick={() => setOpen((prev) => !prev)}
                      className="rounded-full shrink-0 size-8"
                    >
                      <div>
                        <ChevronUp className="size-3 shrink-0" />
                      </div>
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>
            {open && (
                <div
                  key="content"
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="space-y-2 text-sm text-foreground font-medium">
                      <p>
                        Query: <span>{original_query}</span>
                      </p>
                      <div className="flex items-center space-x-2 font-normal">
                        <div>
                          <MoveRight className="size-4 text-muted-foreground" />
                        </div>
                        <p>{enhanced_query}</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-foreground/80">
                          Confidence Score: {confidence_score}
                        </span>
                      </div>
                    </div>

                    <div>
                      <Separator className="my-2" />
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-medium text-foreground">
                        Reasoning:
                      </p>
                      <p className="text-xs text-foreground/80">
                        {reasoning}
                      </p>
                      {usage && (
                        <div className="w-full hidden md:flex justify-end pt-4">
                          <div className="flex items-center space-x-1 text-foreground">
                            <HoverCardUsage usage={usage} />
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </div>
              )}
          </Card>
        </div>
      </div>
    </div>
  );
};
