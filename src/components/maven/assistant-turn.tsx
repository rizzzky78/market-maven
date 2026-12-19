"use client";

import {
  createContext,
  FC,
  ReactNode,
  useContext,
  useId,
  useState,
} from "react";
import { ChevronDown, CircleAlert, Wrench } from "lucide-react";
import { useModelPickerStore } from "@/components/hooks/model-picker-store";
import { useIsLive } from "@/lib/motion/live-motion";
import { ToolCallInfo } from "@/lib/types/ai";
import { cn } from "@/lib/utils";
import { MavenMark } from "./maven-mark";
import { ToolCallCard } from "./tool-call-card";
import { turnColumnClass } from "./wide-view";

/**
 * What is known about a live turn: when it started and which model the
 * composer had picked. Saved turns carry no metadata, so restored history
 * shows none.
 */
export type TurnMeta = { time: Date; model: string };

const TurnMetaContext = createContext<TurnMeta | null>(null);

/** Metadata of the turn the caller renders in, if it is a live turn. */
export const useTurnMeta = () => useContext(TurnMetaContext);

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

/** A short local time such as "10:15 AM", in a `<time>` element. */
export const MessageTime: FC<{ time: Date }> = ({ time }) => (
  <time dateTime={time.toISOString()} className="tabular-nums">
    {timeFormat.format(time)}
  </time>
);

/**
 * Captures the moment a live message mounts (right after it is sent or
 * starts streaming). Restored and shared messages return undefined.
 */
export const useLiveTime = () => {
  const live = useIsLive();
  const [time] = useState(() => (live ? new Date() : undefined));
  return time;
};

/** The round Maven avatar: above the turn on phones, in its gutter from `sm`. */
const MavenAvatar: FC = () => (
  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
    <MavenMark className="size-5" />
  </span>
);

interface ToolStepsProps {
  /** Tool calls of the turn. */
  steps: ToolCallInfo[];
  /** Sub-step views shown with the tool calls (query validation, enhancement). */
  stepViews: ReactNode[];
  /** Whether a sub-step view is still loading. */
  pending: boolean;
}

/**
 * The steps of one turn: its tool call lines, then sub-step views. While any
 * step runs, every line shows inline; once all have settled, two or more
 * fold into an "N steps" disclosure (a single step stays inline, a
 * disclosure for one line would only hide it).
 */
const ToolSteps: FC<ToolStepsProps> = ({ steps, stepViews, pending }) => {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  const lines = [
    ...steps.map((step, index) => <ToolCallCard key={index} {...step} />),
    ...stepViews,
  ];
  if (lines.length === 0) return null;

  const running = pending || steps.some((step) => step.status === "running");

  if (running || lines.length === 1) {
    return <div className="flex flex-col gap-1.5">{lines}</div>;
  }

  const failed = steps.filter((step) => step.status === "error").length;

  return (
    <div className="flex flex-col gap-1.5" data-testid="tool-steps">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="-ml-2 flex min-h-8 w-fit items-center gap-1.5 rounded-full px-2 text-[13px] font-medium text-muted-foreground transition-colors duration-100 hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:min-h-11"
      >
        <Wrench className="size-3.5" aria-hidden />
        <span className="tabular-nums">{lines.length} steps</span>
        {failed > 0 && (
          <span className="flex items-center gap-1 text-destructive">
            <CircleAlert className="size-3.5" aria-hidden />
            <span className="tabular-nums">{failed} failed</span>
          </span>
        )}
        <ChevronDown
          className={cn(
            "size-3.5 transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180"
          )}
          aria-hidden
        />
      </button>
      {open && (
        <div
          id={panelId}
          className="flex animate-in flex-col gap-1.5 duration-200 fade-in motion-reduce:animate-none"
          role="group"
          aria-label="Tool steps"
        >
          {lines}
        </div>
      )}
    </div>
  );
};

interface AssistantTurnProps {
  /** Tool calls the turn ran, in order. */
  steps: ToolCallInfo[];
  /** Sub-step views of a live turn, grouped with its tool calls. */
  stepViews?: ReactNode[];
  /** Whether a sub-step view is still loading. */
  stepsPending?: boolean;
  /** The turn's blocks: prose, tool views, related questions, errors. */
  children: ReactNode;
}

/**
 * One assistant turn: the Maven avatar in a left gutter (above the turn on
 * phones, so blocks keep the full width), then its tool steps and blocks in
 * one column. A live turn records when it started and the
 * model picked for it; the reply's action row shows both (see `useTurnMeta`).
 */
export const AssistantTurn: FC<AssistantTurnProps> = ({
  steps,
  stepViews = [],
  stepsPending = false,
  children,
}) => {
  const time = useLiveTime();
  const [meta] = useState<TurnMeta | null>(() =>
    time
      ? {
          time,
          model: useModelPickerStore.getState().selection?.model ?? "Maven default",
        }
      : null
  );

  return (
    <TurnMetaContext.Provider value={meta}>
      <div
        className="grid grid-cols-1 gap-y-2 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-x-3 sm:gap-y-0"
        data-testid="assistant-turn"
      >
        <MavenAvatar />
        <div className={turnColumnClass}>
          <ToolSteps steps={steps} stepViews={stepViews} pending={stepsPending} />
          {children}
        </div>
      </div>
    </TurnMetaContext.Provider>
  );
};
