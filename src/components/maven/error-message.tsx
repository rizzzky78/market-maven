import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertCircle } from "lucide-react";
import { FC } from "react";

interface ErrorCardProps {
  errorName: string;
  reason: string;
  raw?: unknown;
}

/**
 * Error card of a failed reply or tool, on a destructive tint: icon and
 * title, the reason, and the raw payload in a scrolling well when one is
 * given.
 */
export const ErrorMessage: FC<ErrorCardProps> = ({
  errorName,
  reason,
  raw,
}) => {
  return (
    <div
      className="flex w-full max-w-2xl flex-col gap-2 rounded-2xl bg-destructive/10 p-4"
      role="alert"
      data-testid="error-message"
    >
      <p className="flex items-center gap-2 text-sm font-medium text-foreground">
        <AlertCircle className="size-4 shrink-0 text-destructive" aria-hidden />
        <span>{errorName}</span>
      </p>
      <p className="text-sm text-pretty text-muted-foreground">{reason}</p>
      {raw != null && (
        <details className="mt-1">
          <summary className="w-fit cursor-pointer rounded-sm py-1 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            Details
          </summary>
          <ScrollArea className="mt-2 h-40 w-full rounded-xl bg-background">
            <pre className="p-3 font-mono text-xs">
              {JSON.stringify(raw, null, 2)}
            </pre>
          </ScrollArea>
        </details>
      )}
    </div>
  );
};
