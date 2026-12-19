"use client";

import { FC, useState } from "react";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Clock,
  AlertCircle,
  CheckCircle2,
  BarChart2,
  LoaderCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { RateLimitResponse } from "@/lib/types/ai";

/** Fill of a usage meter: brand, warning from 80%, destructive from 90%. */
const meterColor = (value: number) =>
  value >= 90
    ? "hsl(var(--destructive))"
    : value >= 80
      ? "hsl(var(--warning))"
      : "hsl(var(--brand))";

const percentOf = (current: number, limit: number) =>
  limit > 0 ? Math.min(100, Math.round((current / limit) * 100)) : 0;

/** One usage tile: label, count, meter and what is left. */
const UsageMeter: FC<{
  label: string;
  current: number;
  limit: number;
  remaining: string;
}> = ({ label, current, limit, remaining }) => {
  const value = percentOf(current, limit);
  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-card-foreground">
          {label}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {current} / {limit}
        </span>
      </div>
      <Progress
        value={value}
        className="h-1.5 bg-muted"
        customColor={meterColor(value)}
        aria-label={`${label} used`}
      />
      <span className="text-xs text-muted-foreground tabular-nums">
        {remaining}
      </span>
    </div>
  );
};

interface RateLimitUIProps {
  data: RateLimitResponse;
  isCheckingRateLimit: boolean;
}

/**
 * Usage button of the composer toolbar. It turns warning or destructive (with
 * a text label from `md`) near or at a limit, and opens the usage dialog.
 */
export const RateLimit: FC<RateLimitUIProps> = ({
  data,
  isCheckingRateLimit,
}) => {
  const [open, setOpen] = useState(false);

  const requestsPercentage = percentOf(
    data.current.requests,
    data.limits.requestsPerDay
  );
  const conversationPercentage = percentOf(
    data.current.conversationLength,
    data.limits.conversationLength
  );
  const isApproachingAnyLimit =
    requestsPercentage >= 80 || conversationPercentage >= 80;

  const statusLabel = !data.eligible
    ? "Limited"
    : isApproachingAnyLimit
      ? `${Math.min(data.remaining.requests, data.remaining.messages)} left`
      : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {/** The invisible `after` box grows the 32px button to a 44px hit area on touch. */}
        <Button
          variant="ghost"
          className={cn(
            "relative h-8 min-w-8 gap-1 rounded-full px-2 text-xs font-medium text-muted-foreground after:absolute after:-inset-1.5 hover:text-foreground focus-visible:ring-2 pointer-fine:after:hidden",
            isApproachingAnyLimit && "text-warning hover:text-warning",
            !data.eligible && "text-destructive hover:text-destructive"
          )}
          aria-label="Usage limits"
          data-testid="rate-limit"
        >
          {isCheckingRateLimit ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <BarChart2 className="size-4" aria-hidden />
          )}
          {statusLabel && (
            <span className="hidden tabular-nums md:inline">{statusLabel}</span>
          )}
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-md gap-5 rounded-xl lg:max-w-lg">
        <DialogHeader className="gap-1.5 pr-8 text-left">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Usage limits
            </DialogTitle>
            {data.eligible ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                <CheckCircle2 className="size-3.5" aria-hidden /> Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                <AlertCircle className="size-3.5" aria-hidden /> Limited
              </span>
            )}
          </div>
          <DialogDescription className="text-sm text-pretty">
            {!data.eligible && data.reason === "RPD_LIMIT_EXCEEDED"
              ? "You have reached today's request limit. Try again once it resets."
              : !data.eligible && data.reason === "CONVERSATION_LIMIT_EXCEEDED"
                ? "This conversation has reached its maximum length. Start a new chat to continue."
                : "Your usage today and what is left."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <UsageMeter
            label="Daily requests"
            current={data.current.requests}
            limit={data.limits.requestsPerDay}
            remaining={`${data.remaining.requests} requests left today`}
          />
          <UsageMeter
            label="Conversation length"
            current={data.current.conversationLength}
            limit={data.limits.conversationLength}
            remaining={`${data.remaining.messages} messages left in this chat`}
          />
        </div>

        {data.current.isFirstTimeUser && (
          <p className="rounded-lg bg-muted p-3 text-xs text-pretty text-muted-foreground">
            <span className="font-medium text-foreground">Welcome.</span> As a
            new user you get {data.limits.requestsPerDay} requests a day,
            including 5 bonus requests.
          </p>
        )}

        {data.reset && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="size-3.5 shrink-0" aria-hidden />
            <span>Limits reset at {data.reset.formatted}</span>
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
};
