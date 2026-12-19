"use client";

import { ArrowRight, ChevronDown, LucideIcon, Sparkles } from "lucide-react";
import { type FC, ReactNode, useEffect, useId, useRef, useState } from "react";
import type { LanguageModelUsage } from "ai";
import { useStaggerIn } from "@/lib/motion/live-motion";
import type { QueryEnhancedData } from "@/lib/types/subtools";
import { QueryEnhancementSkeleton } from "@/components/maven/query-enhancement-skeleton";
import { HoverCardUsage } from "@/components/maven/hover-card-usage";
import { humanizeKey } from "@/components/maven/dynamic-object-render";
import { tileClass, tokenClass } from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/**
 * Compact line of a search sub-step (query validation, enhancement), in the
 * same language as the tool call line: icon, label, status and a
 * disclosure; the detail opens below as a result card. Sits in the reading
 * column next to the tool call it belongs to.
 */
export const SubStepTile: FC<{
  icon: LucideIcon;
  label: string;
  status: ReactNode;
  children: ReactNode;
  usage?: LanguageModelUsage;
}> = ({ icon: Icon, label, status, children, usage }) => {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  /** In a live reply the line rises in once, also across its stream and final view. */
  const enterRef = useRef<HTMLDivElement>(null);
  useStaggerIn(enterRef, {
    selector: ":scope > *",
    count: 1,
    channel: `sub-step-${label}`,
  });

  return (
    <div ref={enterRef}>
      <div className="w-full text-[13px]">
        <div className="flex min-h-7 items-center gap-2">
          <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="shrink-0 font-medium">{label}</span>
          <span className="flex min-w-0 items-center">{status}</span>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-100 hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:size-11"
          >
            <ChevronDown
              className={cn(
                "size-3.5 transition-transform duration-200 motion-reduce:transition-none",
                open && "rotate-180"
              )}
              aria-hidden
            />
          </button>
        </div>
        {open && (
          <div
            id={panelId}
            className={cn(tileClass, "mt-1 mb-2 flex flex-col gap-3 sm:ml-5.5")}
          >
            {children}
            {usage && (
              <div className="hidden justify-end md:flex">
                <HoverCardUsage usage={usage} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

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
  useEffect(() => setMounted(true), []);

  if (!mounted) return <QueryEnhancementSkeleton />;

  return (
    <SubStepTile
      icon={Sparkles}
      label="Query enhancement"
      usage={usage}
      status={
        <span className={tokenClass}>{humanizeKey(enhancement_type)}</span>
      }
    >
      <div className="flex flex-col gap-1.5 text-sm">
        <p className="text-muted-foreground line-through decoration-muted-foreground/60">
          {original_query}
        </p>
        <p className="flex items-start gap-2 font-medium">
          <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0 break-words">{enhanced_query}</span>
        </p>
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[13px]">
        <dt className="text-muted-foreground">Confidence</dt>
        <dd className="tabular-nums">
          {Math.round(confidence_score * 100)}%
        </dd>
        <dt className="text-muted-foreground">Reasoning</dt>
        <dd>{reasoning}</dd>
      </dl>
    </SubStepTile>
  );
};
