"use client";

import { FC, useId, useRef, useState } from "react";
import {
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleSlash,
  Loader,
  LucideIcon,
} from "lucide-react";
import { ToolCallInfo, ToolCallStatus } from "@/lib/types/ai";
import { useEnter, useIsLive } from "@/lib/motion/live-motion";
import {
  DURATION,
  Flip,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from "@/lib/motion/gsap";
import { tokenClass } from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

type Described = { summary?: string; chips: string[] };

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const list = (value: unknown) =>
  Array.isArray(value) ? value.filter((v): v is string => !!text(v)) : [];

/**
 * How each tool reads in the chat: a noun label (failed and stopped calls),
 * the verb while it runs and once it is done, and which inputs summarise
 * the call.
 */
const TOOLS: Record<
  string,
  {
    label: string;
    running: string;
    done: string;
    describe: (input: any) => Described;
  }
> = {
  searchProduct: {
    label: "Product search",
    running: "Searching",
    done: "Searched",
    describe: (input) => ({ summary: text(input?.query), chips: [] }),
  },
  getProductDetails: {
    label: "Product details",
    running: "Reading details",
    done: "Read details",
    describe: (input) => ({
      summary: text(input?.query),
      chips: list([input?.source]),
    }),
  },
  productsComparison: {
    label: "Comparison",
    running: "Comparing",
    done: "Compared",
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
    running: "Finding picks",
    done: "Found picks",
    describe: (input) => ({
      summary: text(input?.intent),
      chips: list(input?.scope),
    }),
  },
  webResearch: {
    label: "Web research",
    running: "Researching",
    done: "Researched",
    describe: (input) => ({
      summary: text(input?.question),
      chips: list(input?.products),
    }),
  },
  inquireUser: {
    label: "Clarifying question",
    running: "Asking",
    done: "Asked",
    describe: (input) => ({
      summary: text(input?.purpose),
      chips: list(input?.scope),
    }),
  },
};

/**
 * Status of a call: the icon shape and color carry it at a glance, the label
 * is read by screen readers and shown in text when the call did not finish.
 */
const STATUS: Record<
  ToolCallStatus,
  { label: string; icon: LucideIcon; className: string; visible?: boolean }
> = {
  running: {
    label: "Running",
    icon: Loader,
    className:
      "text-muted-foreground [&_svg]:animate-spin motion-reduce:[&_svg]:animate-none",
  },
  done: { label: "Done", icon: CircleCheck, className: "text-success" },
  error: {
    label: "Failed",
    icon: CircleAlert,
    className: "text-destructive",
    visible: true,
  },
  stopped: {
    label: "Stopped",
    icon: CircleSlash,
    className: "text-muted-foreground",
    visible: true,
  },
};

const formatDuration = (ms: number) =>
  ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}s`;

/** The most input chips shown inline before they collapse into a count. */
const MAX_CHIPS = 3;

/**
 * One tool call of the assistant as a compact inline line: status icon,
 * verb, what it ran on, input tokens and how long it took. The full input
 * is behind a disclosure. The conversation groups these lines into an
 * "N steps" disclosure once the reply settles.
 *
 * Live lines rise in, shimmer while running and Flip their status when the
 * call settles; the disclosure tweens its height (the one height tween
 * DESIGN.md allows). Restored lines render static.
 */
export const ToolCallCard: FC<ToolCallInfo> = ({
  name,
  input,
  status,
  durationMs,
}) => {
  const tool = TOOLS[name] ?? {
    label: name,
    running: name,
    done: name,
    describe: () => ({ chips: [] }),
  };
  const { summary, chips } = tool.describe(input);
  const state = STATUS[status];
  const StatusIcon = state.icon;
  const verb =
    status === "running"
      ? tool.running
      : status === "done"
        ? tool.done
        : tool.label;
  const shownChips = chips.slice(0, MAX_CHIPS);
  const hiddenChips = chips.length - shownChips.length;

  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const live = useIsLive();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEnter(ref, { y: 4 });

  /**
   * While running, the line layout is recorded after every commit; the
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

  const chipList = (className: string) =>
    shownChips.length > 0 && (
      <span className={cn("min-w-0 items-center gap-1", className)}>
        {shownChips.map((chip) => (
          <span key={chip} className={cn(tokenClass, "max-w-40")} title={chip}>
            {chip}
          </span>
        ))}
        {hiddenChips > 0 && (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            +{hiddenChips}
          </span>
        )}
      </span>
    );

  return (
    <div
      ref={ref}
      className={cn(
        "w-full rounded-lg text-[13px]",
        status === "running" && "maven-shimmer"
      )}
      data-testid="tool-call"
      data-tool={name}
      data-status={status}
    >
      <div className="flex min-h-7 items-center gap-2">
        <span
          data-flip-id="status"
          className={cn("flex shrink-0 items-center gap-1", state.className)}
          role={status === "running" ? "status" : undefined}
        >
          <StatusIcon
            key={status}
            data-status-icon
            className="size-3.5"
            aria-hidden
          />
          <span className={cn("text-xs", !state.visible && "sr-only")}>
            {state.label}
          </span>
        </span>
        <span className="shrink-0 font-medium">{verb}</span>
        {summary && (
          <span
            className="min-w-0 truncate text-muted-foreground"
            title={summary}
          >
            {summary}
          </span>
        )}
        {chipList("hidden shrink-0 sm:flex")}
        {durationMs !== undefined && (
          <span
            data-flip-id="duration"
            className="shrink-0 text-xs text-muted-foreground tabular-nums"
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
        )}
      </div>
      {chipList("flex flex-wrap pb-1 pl-5.5 sm:hidden")}
      {open && (
        <div ref={panelRef} id={panelId} className="overflow-hidden">
          <pre className="mt-1 mb-2 ml-5.5 max-h-48 overflow-auto rounded-xl bg-code-bg p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all">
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
