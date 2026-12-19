"use client";

import { FC, useId, useRef, useState } from "react";
import {
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleSlash,
  FileText,
  Globe,
  Loader,
  LucideIcon,
  MessageCircleQuestion,
  Scale,
  Search,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ToolCallInfo, ToolCallStatus } from "@/lib/types/ai";
import { useEnter, useIsLive } from "@/lib/motion/live-motion";
import {
  DURATION,
  Flip,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from "@/lib/motion/gsap";
import { cn } from "@/lib/utils";

type Described = { summary?: string; chips: string[] };

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const list = (value: unknown) =>
  Array.isArray(value) ? value.filter((v): v is string => !!text(v)) : [];

/** What each tool is called in the chat and which inputs summarise a call. */
const TOOLS: Record<
  string,
  { label: string; icon: LucideIcon; describe: (input: any) => Described }
> = {
  searchProduct: {
    label: "Product search",
    icon: Search,
    describe: (input) => ({ summary: text(input?.query), chips: [] }),
  },
  getProductDetails: {
    label: "Product details",
    icon: FileText,
    describe: (input) => ({
      summary: text(input?.query),
      chips: list([input?.source]),
    }),
  },
  productsComparison: {
    label: "Comparison",
    icon: Scale,
    describe: (input) => ({
      summary: list(
        Array.isArray(input?.compare)
          ? input.compare.map((c: { title?: unknown }) => c?.title)
          : []
      ).join(" vs "),
      chips: [],
    }),
  },
  recommendator: {
    label: "Recommendations",
    icon: Sparkles,
    describe: (input) => ({
      summary: text(input?.intent),
      chips: list(input?.scope),
    }),
  },
  webResearch: {
    label: "Web research",
    icon: Globe,
    describe: (input) => ({
      summary: text(input?.question),
      chips: list(input?.products),
    }),
  },
  inquireUser: {
    label: "Clarifying question",
    icon: MessageCircleQuestion,
    describe: (input) => ({
      summary: text(input?.purpose),
      chips: list(input?.scope),
    }),
  },
};

const STATUS: Record<
  ToolCallStatus,
  { label: string; icon: LucideIcon; className: string }
> = {
  running: {
    label: "Running",
    icon: Loader,
    className: "text-muted-foreground [&_svg]:animate-spin motion-reduce:[&_svg]:animate-none",
  },
  done: { label: "Done", icon: CircleCheck, className: "text-success" },
  error: { label: "Failed", icon: CircleAlert, className: "text-destructive" },
  stopped: {
    label: "Stopped",
    icon: CircleSlash,
    className: "text-muted-foreground",
  },
};

const formatDuration = (ms: number) =>
  ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`;

/**
 * One tool call of the assistant: which tool ran, the inputs it ran with, its
 * status and how long it took. The full input is behind a disclosure.
 *
 * Live cards scale in, shimmer while running and Flip their status row when
 * the call settles; the disclosure tweens its height (the one height tween
 * DESIGN.md allows). Restored cards render static.
 */
export const ToolCallCard: FC<ToolCallInfo> = ({
  name,
  input,
  status,
  durationMs,
}) => {
  const tool = TOOLS[name] ?? {
    label: name,
    icon: Wrench,
    describe: () => ({ chips: [] }),
  };
  const { summary, chips } = tool.describe(input);
  const state = STATUS[status];
  const Icon = tool.icon;
  const StatusIcon = state.icon;

  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const live = useIsLive();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEnter(ref, { scale: 0.98 });

  /**
   * While running, the status row layout is recorded after every commit; the
   * commit that settles the call replays it as a Flip, and the duration that
   * appears fades in.
   */
  useGSAP(
    () => {
      const targets = ref.current?.querySelectorAll("[data-flip-id]");
      if (!targets) return;
      if (status === "running") {
        flipState.current = Flip.getState(targets);
        return;
      }
      const recorded = flipState.current;
      flipState.current = null;
      if (!recorded || !live || prefersReducedMotion()) return;
      Flip.from(recorded, {
        targets,
        duration: DURATION.base,
        ease: "maven.inOut",
        onEnter: (entering) =>
          gsap.fromTo(
            entering,
            { opacity: 0 },
            { opacity: 1, duration: DURATION.base }
          ),
      });
      gsap.from("[data-status-icon]", {
        opacity: 0,
        scale: 0.6,
        duration: DURATION.base,
        clearProps: "transform,opacity",
      });
    },
    { scope: ref, dependencies: [status, input] }
  );

  /** Opens with a height tween from 0; under reduced motion it just appears. */
  useGSAP(
    () => {
      if (!open || !panelRef.current || prefersReducedMotion()) return;
      gsap.from(panelRef.current, {
        height: 0,
        opacity: 0,
        duration: DURATION.base,
        ease: "maven.inOut",
        clearProps: "height,opacity",
      });
    },
    { scope: ref, dependencies: [open] }
  );

  const { contextSafe } = useGSAP({ scope: ref });
  const toggleInput = contextSafe(() => {
    const panel = panelRef.current;
    if (!open || !panel || prefersReducedMotion()) {
      setOpen(!open);
      return;
    }
    gsap.to(panel, {
      height: 0,
      opacity: 0,
      duration: DURATION.base,
      ease: "maven.inOut",
      onComplete: () => setOpen(false),
    });
  });

  return (
    <div
      ref={ref}
      className={cn(
        "w-full rounded-lg border bg-card px-3 py-1.5 text-sm",
        status === "running" && "maven-shimmer"
      )}
      data-testid="tool-call"
      data-tool={name}
      data-status={status}
    >
      <div className="flex min-h-8 items-center gap-2">
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 truncate text-[13px] font-medium sm:shrink-0">
          {tool.label}
        </span>
        <span
          className="hidden min-w-0 flex-1 truncate text-xs text-muted-foreground sm:block"
          title={summary}
        >
          {summary}
        </span>
        <span
          data-flip-id="status"
          className={cn(
            "ml-auto flex shrink-0 items-center gap-1 text-xs",
            summary && "sm:ml-0",
            state.className
          )}
          role={status === "running" ? "status" : undefined}
        >
          <StatusIcon
            key={status}
            data-status-icon
            className="size-3.5"
            aria-hidden
          />
          {state.label}
        </span>
        {durationMs !== undefined && (
          <span
            data-flip-id="duration"
            className="shrink-0 text-xs tabular-nums text-muted-foreground"
          >
            {formatDuration(durationMs)}
          </span>
        )}
        {input !== undefined && (
          <button
            type="button"
            onClick={toggleInput}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Hide input" : "Show input"}
            title={open ? "Hide input" : "Show input"}
            className="-mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-100 hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:size-11"
          >
            <ChevronDown
              className={cn(
                "size-4 transition-transform duration-200 motion-reduce:transition-none",
                open && "rotate-180"
              )}
              aria-hidden
            />
          </button>
        )}
      </div>
      {summary && (
        <p className="truncate pb-1 pl-6 text-xs text-muted-foreground sm:hidden">
          {summary}
        </p>
      )}
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1 pb-1.5 pl-6">
          {chips.map((chip) => (
            <Badge
              key={chip}
              variant="outline"
              className="rounded-full px-2 py-0 text-xs font-normal"
            >
              {chip}
            </Badge>
          ))}
        </div>
      )}
      {open && (
        <div ref={panelRef} id={panelId} className="overflow-hidden">
          <pre className="mb-1.5 max-h-48 overflow-auto rounded-md bg-code-bg p-2 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all">
            {JSON.stringify(input, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

const STAGE_HEAD: Record<string, string> = {
  api: "Fetching live data",
  database: "Working with saved data",
  stream: "Generating",
  tool: "Running tool",
};

const STAGE_SUB: Record<string, string> = {
  initial: "starting",
  "requesting-data": "requesting",
  generating: "writing",
  success: "received",
  done: "finishing",
  "save-state": "saving",
  "not-found": "nothing found",
  error: "hit an error",
  "partial-done": "partly done",
  "next-action": "next step",
  "fatal-error": "failed",
};

/** Readable label for a generation `process` such as `stream:generating`. */
export const describeStage = (process: string) => {
  const [head, sub] = process.split(":");
  const label = STAGE_HEAD[head];
  return label ? `${label} · ${STAGE_SUB[sub] ?? sub}` : process;
};
