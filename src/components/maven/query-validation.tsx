"use client";

import { type FC, useEffect, useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  CircleX,
  SearchCheck,
  TriangleAlert,
} from "lucide-react";
import type { LanguageModelUsage } from "ai";
import { Progress } from "@/components/ui/progress";
import type { QueryValidationData } from "@/lib/types/subtools";
import { SubStepTile } from "@/components/maven/query-enhancement";
import { humanizeKey } from "@/components/maven/dynamic-object-render";
import { QueryValidationSkeleton } from "@/components/maven/query-validation-skeleton";

export type QueryValidationProps = {
  data: QueryValidationData;
  usage?: LanguageModelUsage;
};

/** Score bar color by band; the score is always shown as text beside it. */
const scoreColor = (score: number) =>
  score >= 7
    ? "hsl(var(--success))"
    : score >= 4
      ? "hsl(var(--warning))"
      : "hsl(var(--destructive))";

const Chips: FC<{ items: string[] }> = ({ items }) => (
  <ul className="flex flex-wrap gap-1.5">
    {items.map((item) => (
      <li key={item} className="rounded-full bg-foreground/5 px-2.5 py-0.5 text-xs">
        {humanizeKey(item)}
      </li>
    ))}
  </ul>
);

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
  useEffect(() => setMounted(true), []);

  if (!mounted) return <QueryValidationSkeleton />;

  const flags = red_flags.filter((flag) => flag !== "none_detected");
  const checks = [
    { ok: is_electronic_product, label: "Electronic product" },
    { ok: brand_verified, label: "Brand verified" },
    { ok: product_exists, label: "Product exists" },
    { ok: specifications_found, label: "Specs found" },
  ];

  return (
    <SubStepTile
      icon={SearchCheck}
      label="Query validation"
      usage={usage}
      status={
        product_exists ? (
          <span className="flex shrink-0 items-center gap-1 text-xs text-success">
            <CircleCheck className="size-3.5" aria-hidden />
            Verified
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1 text-xs text-destructive">
            <CircleAlert className="size-3.5" aria-hidden />
            Unverified
          </span>
        )
      }
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="min-w-0 truncate font-medium" title={query_input}>
            {query_input}
          </span>
          <span className="shrink-0 tabular-nums text-muted-foreground">
            Score <span className="font-medium text-foreground">{validation_score}/10</span>
          </span>
        </div>
        <Progress
          value={validation_score * 10}
          className="h-1 bg-foreground/10"
          customColor={scoreColor(validation_score)}
          aria-label="Validation score"
        />
      </div>

      <ul className="grid grid-cols-1 gap-1.5 text-[13px] min-[360px]:grid-cols-2">
        {checks.map(({ ok, label }) => (
          <li key={label} className="flex items-center gap-1.5">
            {ok ? (
              <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
            ) : (
              <CircleX className="size-4 shrink-0 text-destructive" aria-hidden />
            )}
            <span>
              {label}
              <span className="sr-only">: {ok ? "yes" : "no"}</span>
            </span>
          </li>
        ))}
      </ul>

      <Chips
        items={[
          product_category,
          market_availability,
          `${confidence_level}_confidence`,
        ]}
      />

      {flags.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl bg-background p-3 text-[13px] text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            <p className="font-medium">Red flags</p>
            <ul className="list-disc pl-4">
              {flags.map((flag) => (
                <li key={flag}>{humanizeKey(flag)}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <dl className="flex flex-col gap-3 text-[13px]">
        <div>
          <dt className="mb-0.5 text-muted-foreground">Reasoning</dt>
          <dd>{detailed_reasoning}</dd>
        </div>
        {information_sources.length > 0 && (
          <div>
            <dt className="mb-1 text-muted-foreground">Sources</dt>
            <dd>
              <Chips items={information_sources} />
            </dd>
          </div>
        )}
        {alternative_suggestions.length > 0 && (
          <div>
            <dt className="mb-0.5 text-muted-foreground">Alternatives</dt>
            <dd>
              <ul className="list-disc pl-4">
                {alternative_suggestions.map((suggestion, index) => (
                  <li key={index}>{suggestion}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
    </SubStepTile>
  );
};
