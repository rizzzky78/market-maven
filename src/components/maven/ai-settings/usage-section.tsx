"use client";

import { FC, useEffect, useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  MODEL_ROLE_INFO,
  type ModelRole,
  type Preferences,
  type UsageSummary,
} from "@/lib/agents/ai-settings-schema";
import { getPreset, type ProviderId, providerIds } from "@/lib/agents/providers";
import { clearUsage, loadUsageSummary, savePreferences } from "@/lib/service/ai-settings/actions";
import { cn } from "@/lib/utils";
import { ghostActionClass, secondaryActionClass } from "@/components/maven/tool-tile";
import {
  CHECKBOX_CLASS,
  destructiveActionClass,
  SETTINGS_DIALOG_CLASS,
  SettingsRow,
  SettingsSection,
} from "./settings-section";

const RANGES = [7, 30, 90] as const;

const formatTokens = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

const providerLabel = (provider: string) =>
  provider === "maven"
    ? "Maven default"
    : (providerIds as string[]).includes(provider)
      ? getPreset(provider as ProviderId).label
      : provider;

const roleLabel = (role: string) => MODEL_ROLE_INFO[role as ModelRole]?.label ?? role;

const DAY_MS = 86_400_000;

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** `2026-12-19` as "Dec 19"; days are UTC like the server buckets. */
const formatDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`));

/**
 * One entry per UTC day of the range, ending today. The server only returns
 * days with usage, so empty days are filled in to keep bars on a time axis.
 */
const fillDays = (summary: UsageSummary) => {
  const byDay = new Map(summary.daily.map((d) => [d.day, d]));
  const today = Date.now();
  return Array.from({ length: summary.days }, (_, i) => {
    const day = new Date(today - (summary.days - 1 - i) * DAY_MS).toISOString().slice(0, 10);
    return byDay.get(day) ?? { day, input: 0, output: 0 };
  });
};

type UsageSectionProps = {
  summary: UsageSummary;
  preferences: Preferences;
};

/** Token usage per model, role and day, plus the tracking switch. */
export const UsageSection: FC<UsageSectionProps> = ({ summary: initial, preferences }) => {
  const [summary, setSummary] = useState(initial);
  const [loading, startLoading] = useTransition();
  const [saving, startSaving] = useTransition();

  /** A server refresh (after clearing) brings a new 30 day summary. */
  useEffect(() => setSummary(initial), [initial]);

  const onRange = (days: number) =>
    startLoading(async () => {
      const result = await loadUsageSummary(days);
      if (result.ok) setSummary(result.data);
      else toast.error(result.error);
    });

  const onTrack = (trackUsage: boolean) =>
    startSaving(async () => {
      const result = await savePreferences({ ...preferences, trackUsage });
      if (!result.ok) toast.error(result.error);
      else toast.success(trackUsage ? "Usage tracking on" : "Usage tracking off");
    });

  const onClear = () =>
    startSaving(async () => {
      const result = await clearUsage();
      if (result.ok) toast.success("Usage history cleared");
      else toast.error(result.error);
    });

  const { totals } = summary;
  const days = fillDays(summary);
  const peak = Math.max(1, ...days.map((d) => d.input + d.output));

  return (
    <SettingsSection
      id="usage"
      wide
      title="Usage"
      description="Tokens reported by the providers for your requests. Costs depend on each provider's pricing."
      action={
        <div className="inline-flex rounded-xl bg-foreground/5 p-1" role="group" aria-label="Time range">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => onRange(range)}
              disabled={loading}
              aria-pressed={summary.days === range}
              className="h-8 rounded-lg px-3 text-[13px] font-medium text-muted-foreground transition-colors duration-100 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-pressed:bg-foreground/10 aria-pressed:font-semibold aria-pressed:text-foreground pointer-coarse:h-11"
            >
              {range} days
            </button>
          ))}
        </div>
      }
    >
      <div
        className={cn(
          "flex flex-col gap-8 p-4 transition-opacity duration-200 @2xl:p-5",
          loading && "opacity-60"
        )}
        aria-busy={loading}
      >
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-x-4 gap-y-4">
          {[
            ["Model calls", totals.calls],
            ["Input tokens", totals.input],
            ["Output tokens", totals.output],
            ["Reasoning tokens", totals.reasoning],
            ["Cached input", totals.cached],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="text-[13px] text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold tracking-tight tabular-nums">
                {formatTokens.format(value as number)}
              </dd>
            </div>
          ))}
        </dl>

        {totals.calls === 0 ? (
          <p className="rounded-xl bg-background/60 px-4 py-8 text-center text-sm text-muted-foreground">
            {preferences.trackUsage
              ? `No usage in the last ${summary.days} days yet.`
              : "Usage tracking is off, so nothing is recorded."}
          </p>
        ) : (
          <figure className="flex flex-col gap-3">
            <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="text-sm font-medium">Daily tokens</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                Peak {formatTokens.format(peak)} a day
              </span>
            </figcaption>
            <div
              className="flex h-40 items-end gap-px border-b border-foreground/15 @lg:gap-0.5"
              role="img"
              aria-label={`Daily token usage over the last ${summary.days} days, peaking at ${formatTokens.format(peak)} tokens`}
            >
              {days.map((d) => (
                <div
                  key={d.day}
                  title={`${formatDay(d.day)}: ${formatTokens.format(d.input)} in, ${formatTokens.format(d.output)} out`}
                  className="flex min-w-0.5 flex-1 flex-col justify-end overflow-hidden rounded-t-[3px] transition-opacity duration-100 hover:opacity-75"
                  style={{ height: `${((d.input + d.output) / peak) * 100}%` }}
                >
                  <div className="bg-foreground/75" style={{ flexGrow: d.output || 0.0001 }} />
                  <div className="bg-foreground/25" style={{ flexGrow: d.input || 0.0001 }} />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-muted-foreground tabular-nums">
              <span>{formatDay(days[0].day)}</span>
              <span className="flex gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-sm bg-foreground/25" aria-hidden /> Input
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-sm bg-foreground/75" aria-hidden /> Output
                </span>
              </span>
              <span>Today</span>
            </div>
          </figure>
        )}
      </div>

      {totals.calls > 0 && (
        <div className="grid gap-8 p-4 @2xl:p-5 @3xl:grid-cols-2">
          <UsageTable
            title="By model"
            mono
            rows={summary.byModel.map((m) => ({
              key: `${m.provider}:${m.model}`,
              label: m.model,
              sub: providerLabel(m.provider),
              calls: m.calls,
              input: m.input,
              output: m.output,
            }))}
          />
          <UsageTable
            title="By role"
            rows={summary.byRole.map((r) => ({
              key: r.role,
              label: roleLabel(r.role),
              calls: r.calls,
              input: r.input,
              output: r.output,
            }))}
          />
        </div>
      )}

      <SettingsRow
        label="Tracking"
        hint="Stores model, role and token counts per call, never the conversation itself."
      >
        <label htmlFor="usage-track" className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm pointer-coarse:min-h-11">
          <Checkbox
            id="usage-track"
            className={CHECKBOX_CLASS}
            checked={preferences.trackUsage}
            onCheckedChange={(checked) => onTrack(checked === true)}
            disabled={saving}
          />
          Record token usage
        </label>
      </SettingsRow>

      <SettingsRow label="Usage history" hint="Deletes every recorded call. Your chats are not affected.">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              className={cn(ghostActionClass, "-ml-3 text-destructive hover:bg-destructive/10 hover:text-destructive")}
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
              ) : (
                <Trash2 className="size-4" aria-hidden />
              )}
              Clear history
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className={SETTINGS_DIALOG_CLASS}>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear usage history?</AlertDialogTitle>
              <AlertDialogDescription>
                All recorded token usage is deleted permanently. This cannot be
                undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel className={cn(secondaryActionClass, "mt-0 border-0")}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onClear} className={destructiveActionClass}>
                Clear history
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SettingsRow>
    </SettingsSection>
  );
};

const UsageTable: FC<{
  title: string;
  /** Labels are ids (model names), set as mono tokens. */
  mono?: boolean;
  rows: { key: string; label: string; sub?: string; calls: number; input: number; output: number }[];
}> = ({ title, mono, rows }) => (
  <div className="min-w-0">
    <h3 className="text-sm font-medium">{title}</h3>
    <div className="mt-2 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th scope="col" className="py-2 pr-3 font-normal">Name</th>
            <th scope="col" className="px-3 py-2 text-right font-normal">Calls</th>
            <th scope="col" className="px-3 py-2 text-right font-normal">Input</th>
            <th scope="col" className="py-2 pl-3 text-right font-normal">Output</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-background border-t border-background">
          {rows.map((row) => (
            <tr key={row.key}>
              <td className="w-full max-w-0 py-2.5 pr-3">
                <span className={cn("block truncate", mono && "font-mono text-[13px]")} title={row.label}>
                  {row.label}
                </span>
                {row.sub && <span className="block truncate text-xs text-muted-foreground">{row.sub}</span>}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums">{row.calls}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{formatTokens.format(row.input)}</td>
              <td className="py-2.5 pl-3 text-right tabular-nums">{formatTokens.format(row.output)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
