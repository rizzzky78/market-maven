import { LanguageModelUsage } from "ai";
import { FC } from "react";
import { Gauge } from "lucide-react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

type HoverCardUsageProps = {
  usage: LanguageModelUsage;
};

/** Token usage of one tool step, shown on hover or focus of a small pill. */
export const HoverCardUsage: FC<HoverCardUsageProps> = ({ usage }) => (
  <HoverCard>
    <HoverCardTrigger asChild>
      <button
        type="button"
        className="flex h-8 items-center gap-1.5 rounded-full bg-foreground/5 px-3 text-xs text-muted-foreground transition-colors duration-100 hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11"
      >
        <Gauge className="size-3.5" aria-hidden />
        Usage
      </button>
    </HoverCardTrigger>
    <HoverCardContent className="flex w-80 flex-col gap-2 rounded-xl bg-surface-raised text-xs shadow-sm">
      <p className="font-medium">Tokens used by this step</p>
      <pre className="max-h-60 overflow-auto rounded-md bg-code-bg p-2 font-mono leading-relaxed">
        {JSON.stringify(usage, null, 2)}
      </pre>
    </HoverCardContent>
  </HoverCard>
);
