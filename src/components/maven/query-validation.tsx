"use client";

import { type FC, useEffect, useRef, useState } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronUp,
  SearchCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { LanguageModelUsage } from "ai";
import type { QueryValidationData } from "@/lib/types/subtools";
import { HoverCardUsage } from "./hover-card-usage";
import { QueryValidationSkeleton } from "./query-validation-skeleton";

export type QueryValidationProps = {
  data: QueryValidationData;
  usage?: LanguageModelUsage;
};

export const QueryValidation: FC<QueryValidationProps> = ({ data, usage }) => {
  const {
    query_input,
    is_electronic_product,
    product_exists,
    product_category,
    brand_verified,
    market_availability,
    information_sources,
    confidence_level,
    validation_score,
    detailed_reasoning,
    specifications_found,
    alternative_suggestions,
    red_flags,
  } = data;

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  const formatLabel = (str: string) => {
    return str
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const getConfidenceColor = (
    level: QueryValidationData["confidence_level"]
  ) => {
    switch (level) {
      case "very_high":
        return "bg-success";
      case "high":
        return "bg-success/80";
      case "medium":
        return "bg-warning";
      case "low":
        return "bg-warning/80";
      case "very_low":
        return "bg-destructive";
      default:
        return "bg-muted-foreground";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return "hsl(var(--success))";
    if (score >= 6) return "hsl(var(--success) / 0.8)";
    if (score >= 4) return "hsl(var(--warning))";
    if (score >= 2) return "hsl(var(--warning) / 0.8)";
    return "hsl(var(--destructive))";
  };

  const getStatusIcon = (status: boolean) => {
    return status ? (
      <CheckCircle2 className="h-4 w-4 text-success" />
    ) : (
      <XCircle className="h-4 w-4 text-destructive" />
    );
  };

    useEffect(() => {
    setMounted(true);
  }, []);

  /** In a live reply the view's sections rise in once, also across its stream and final view. */
  const enterRef = useRef<HTMLDivElement>(null);
  useStaggerIn(enterRef, {
    selector: ":scope > *",
    count: mounted ? 1 : 0,
    channel: "validation",
  });

  if (!mounted) return <QueryValidationSkeleton />;

  return (
    <div ref={enterRef} className="w-full flex justify-start">
      <div className="w-[90%] md:w-full">
        <Card className="w-full md:w-[448px] bg-muted rounded-xl">
          <CardHeader className="pl-4 pr-2 py-[7px] w-full">
            <div className="w-full flex justify-between items-center space-x-3">
              <div className="flex items-center space-x-2">
                <div>
                  <SearchCheck className="size-4 text-muted-foreground" />
                </div>
                <h3 className="text-xs">Query Validation</h3>
              </div>
              <div className="flex items-center space-x-2">
                <div>
                  <Badge
                    variant={product_exists ? "outline" : "destructive"}
                    className="text-xs px-3 py-1 rounded-full font-normal"
                  >
                    {product_exists ? "Verified" : "Unverified"}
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
                style={{ overflow: "hidden" }}
              >
                <CardContent className="p-4 pt-2">
                  <div className="pb-3">
                    <h3
                      className="text-sm text-foreground font-medium leading-none truncate max-w-[200px]"
                      title={query_input}
                    >
                      {query_input}
                    </h3>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-foreground/90">
                          Validation Score
                        </span>
                        <span className="font-medium">
                          {validation_score}/10
                        </span>
                      </div>
                      <div className="relative">
                        <Progress
                          value={validation_score * 10}
                          className="h-[3px]"
                          customColor={getScoreColor(validation_score)}
                        />
                      </div>
                    </div>

                    <div className="py-[10px] grid grid-cols-2 gap-2 text-xs text-foreground/80">
                      {[
                        {
                          status: is_electronic_product,
                          label: "Electronic Product",
                        },
                        { status: brand_verified, label: "Brand Verified" },
                        { status: product_exists, label: "Product Exists" },
                        { status: specifications_found, label: "Specs Found" },
                      ].map((item, index) => (
                        <div
                          key={item.label}
                          className="flex items-center gap-1.5"
                        >
                          <div>
                            {getStatusIcon(item.status)}
                          </div>
                          <span>{item.label}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1.5 *:border-input">
                      {[
                        formatLabel(product_category),
                        formatLabel(market_availability),
                        formatLabel(confidence_level),
                      ].map((label, index) => (
                        <div
                          key={label}
                        >
                          <Badge
                            variant="outline"
                            className={cn(
 "text-xs px-2 py-1 h-6 rounded-full font-normal",
                              index === 2
                                ? getConfidenceColor(confidence_level)
                                : ""
                            )}
                          >
                            {label}
                          </Badge>
                        </div>
                      ))}
                    </div>

                    {red_flags.length > 0 &&
                        red_flags[0] !== "none_detected" && (
                          <div className="flex items-start gap-1.5 p-2 rounded-sm">
                            <div>
                              <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs font-medium text-destructive">
                                Red Flags:
                              </p>
                              <ul className="text-xs text-destructive pl-3 list-disc">
                                {red_flags.map((flag) => (
                                  <li
                                    key={flag}
                                  >
                                    {formatLabel(flag)}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                  </div>

                                      <Separator className="my-3" />

                  <div className="space-y-3 text-xs">
                    <div>
                      <p className="font-medium mb-1 text-foreground">
                        Reasoning:
                      </p>
                      <p className="text-foreground/80">
                        {detailed_reasoning}
                      </p>
                    </div>

                    <div className="flex flex-col">
                      <p className="font-medium text-foreground mb-1">
                        Information Sources:
                      </p>
                      <div className="flex flex-wrap gap-1.5 *:border-input">
                        {information_sources.map((source) => (
                          <div key={source}>
                            <Badge
                              variant="outline"
                              className="text-xs rounded-full font-normal h-6 py-1 px-2"
                            >
                              {formatLabel(source)}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>

                    {alternative_suggestions.length > 0 && (
                        <div>
                          <p className="font-medium mb-1 text-foreground">
                            Alternative Suggestions:
                          </p>
                          <ul className="pl-4 list-disc text-foreground/80">
                            {alternative_suggestions.map(
                              (suggestion, index) => (
                                <li
                                  key={index}
                                >
                                  {suggestion}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                    {usage && (
                      <div className="w-full hidden md:flex justify-end">
                        <HoverCardUsage usage={usage} />
                      </div>
                    )}
                  </div>
                </CardContent>
              </div>
            )}
        </Card>
      </div>
    </div>
  );
};
