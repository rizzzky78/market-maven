"use client";

import { FC, FormEvent, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import {
  ANALYSIS_DEPTHS,
  ANALYSIS_PRIORITIES,
  type AnalysisPriority,
  CHAT_STYLES,
  CHAT_TONES,
  INSTRUCTIONS_MAX_LENGTH,
  type Preferences,
} from "@/lib/agents/ai-settings-schema";
import { savePreferences } from "@/lib/service/ai-settings/actions";
import { cn } from "@/lib/utils";
import { ghostActionClass, neutralActionClass } from "@/components/maven/tool-tile";
import { CHECKBOX_CLASS, SettingsFormFooter, SettingsRow, SettingsSection } from "./settings-section";

const PART_HEADINGS = {
  behavior: {
    title: "Chat behavior",
    description:
      "How Maven writes to you. These apply to the chat reply and every tool's insight, on Maven's models and your own.",
  },
  analysis: {
    title: "Analysis",
    description:
      "What Maven weighs when it researches, compares and recommends products. A request's own details always take priority.",
  },
} as const;

const STYLE_INFO: Record<Preferences["style"], string> = {
  concise: "Short answers that lead with the verdict",
  balanced: "Maven's default mix of answer and explanation",
  detailed: "Thorough reasoning, trade-offs and alternatives",
};

const TONE_INFO: Record<Preferences["tone"], string> = {
  neutral: "Plain and factual",
  friendly: "Warm and conversational",
  professional: "Precise, consultant-style",
};

const DEPTH_INFO: Record<Preferences["depth"], string> = {
  quick: "Only the facts that decide the purchase",
  standard: "Balanced coverage of specs and value",
  deep: "Specs, real-world performance, ownership costs, known issues",
};

const PART_FIELDS = {
  behavior: ["instructions", "style", "tone", "language"],
  analysis: ["depth", "priorities", "currency"],
} as const satisfies Record<string, readonly (keyof Preferences)[]>;

const pick = (prefs: Preferences, part: keyof typeof PART_FIELDS) =>
  Object.fromEntries(PART_FIELDS[part].map((key) => [key, prefs[key]]));

const capitalize = (value: string) => value[0].toUpperCase() + value.slice(1);

type PreferencesSectionProps = {
  part: "behavior" | "analysis";
  preferences: Preferences;
};

/**
 * Chat behavior (custom instructions, style, tone, language) or analysis
 * preferences (depth, priorities, budget). Both parts save the whole
 * preferences record, so each starts from the stored values.
 */
export const PreferencesSection: FC<PreferencesSectionProps> = ({ part, preferences }) => {
  const [draft, setDraft] = useState<Preferences>(preferences);
  const [budget, setBudget] = useState(preferences.budgetMax?.toString() ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty =
    JSON.stringify(pick(draft, part)) !== JSON.stringify(pick(preferences, part)) ||
    (part === "analysis" && budget !== (preferences.budgetMax?.toString() ?? ""));

  const update = (patch: Partial<Preferences>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(null);
  };

  const togglePriority = (priority: AnalysisPriority, on: boolean) =>
    update({
      priorities: on
        ? [...draft.priorities, priority]
        : draft.priorities.filter((p) => p !== priority),
    });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      /** Only this part's fields change; the rest keeps the stored values. */
      const result = await savePreferences({
        ...preferences,
        ...pick(draft, part),
        ...(part === "analysis" && { budgetMax: budget ? Number(budget) : null }),
      });
      if (!result.ok) setError(result.error);
      else toast.success(part === "behavior" ? "Chat behavior saved" : "Analysis preferences saved");
    });
  };

  return (
    <SettingsSection id={part} {...PART_HEADINGS[part]}>
      <form onSubmit={onSubmit} className="flex flex-col divide-y divide-background">
        {part === "behavior" ? (
          <>
            <SettingsRow
              label="Custom instructions"
              htmlFor="pref-instructions"
              hint={`Context about you and how you like answers, such as "I live in Jakarta and prefer brands with local service centers". They cannot change Maven's tools or safety rules.`}
            >
              <Textarea
                id="pref-instructions"
                rows={5}
                maxLength={INSTRUCTIONS_MAX_LENGTH}
                placeholder="Anything Maven should always keep in mind"
                value={draft.instructions ?? ""}
                onChange={(e) => update({ instructions: e.target.value })}
                aria-describedby="pref-instructions-count"
                className="resize-y"
              />
              <p id="pref-instructions-count" className="mt-1.5 text-right text-xs text-muted-foreground tabular-nums">
                {draft.instructions?.length ?? 0} / {INSTRUCTIONS_MAX_LENGTH}
              </p>
            </SettingsRow>

            <OptionGroup
              id="pref-style"
              label="Response style"
              hint="How much Maven explains around the answer."
              value={draft.style}
              options={CHAT_STYLES}
              info={STYLE_INFO}
              onChange={(style) => update({ style })}
            />

            <OptionGroup
              id="pref-tone"
              label="Tone"
              value={draft.tone}
              options={CHAT_TONES}
              info={TONE_INFO}
              onChange={(tone) => update({ tone })}
            />

            <SettingsRow
              label="Response language"
              htmlFor="pref-language"
              hint="Empty replies in the language you write in."
            >
              <Input
                id="pref-language"
                maxLength={40}
                placeholder="For example English or Bahasa Indonesia"
                value={draft.language ?? ""}
                onChange={(e) => update({ language: e.target.value })}
              />
            </SettingsRow>
          </>
        ) : (
          <>
            <OptionGroup
              id="pref-depth"
              label="Depth"
              hint="How far Maven digs before it answers."
              value={draft.depth}
              options={ANALYSIS_DEPTHS}
              info={DEPTH_INFO}
              onChange={(depth) => update({ depth })}
            />

            <SettingsRow
              label="Priorities"
              labelId="pref-priorities"
              hint="Aspects to weigh first in comparisons and recommendations."
            >
              <div role="group" aria-labelledby="pref-priorities" className="grid gap-x-4 @md:grid-cols-2 @2xl:grid-cols-1 @4xl:grid-cols-2">
                {(Object.keys(ANALYSIS_PRIORITIES) as AnalysisPriority[]).map((priority) => (
                  <label
                    key={priority}
                    className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm pointer-coarse:min-h-11"
                  >
                    <Checkbox
                      className={CHECKBOX_CLASS}
                      checked={draft.priorities.includes(priority)}
                      onCheckedChange={(checked) => togglePriority(priority, checked === true)}
                    />
                    {ANALYSIS_PRIORITIES[priority]}
                  </label>
                ))}
              </div>
            </SettingsRow>

            <SettingsRow label="Currency" htmlFor="pref-currency" hint="ISO code, such as IDR.">
              <Input
                id="pref-currency"
                maxLength={8}
                placeholder="IDR"
                value={draft.currency ?? ""}
                onChange={(e) => update({ currency: e.target.value.toUpperCase() })}
                className="max-w-32 font-mono uppercase"
              />
            </SettingsRow>

            <SettingsRow
              label="Default budget ceiling"
              htmlFor="pref-budget"
              hint="Used when a request names no budget."
            >
              <Input
                id="pref-budget"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder="No ceiling"
                value={budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  setError(null);
                }}
                className="max-w-60 tabular-nums"
              />
            </SettingsRow>
          </>
        )}

        {error && (
          <p className="px-4 py-3 text-sm text-destructive @2xl:px-5" role="alert">
            {error}
          </p>
        )}

        <SettingsFormFooter dirty={dirty}>
          {dirty && (
            <Button
              type="button"
              variant="ghost"
              className={ghostActionClass}
              onClick={() => {
                setDraft(preferences);
                setBudget(preferences.budgetMax?.toString() ?? "");
              }}
              disabled={pending}
            >
              Discard
            </Button>
          )}
          <Button type="submit" className={neutralActionClass} disabled={!dirty || pending}>
            {pending && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
            Save
          </Button>
        </SettingsFormFooter>
      </form>
    </SettingsSection>
  );
};

const OptionGroup = <T extends string>({
  id,
  label,
  hint,
  value,
  options,
  info,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: T;
  options: readonly T[];
  info: Record<T, string>;
  onChange: (value: T) => void;
}) => (
  <SettingsRow label={label} labelId={`${id}-label`} hint={hint}>
    <RadioGroup
      value={value}
      onValueChange={(next) => onChange(next as T)}
      aria-labelledby={`${id}-label`}
      className="flex flex-col gap-1"
    >
      {options.map((option) => (
        <label
          key={option}
          className={cn(
            "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-100 hover:bg-foreground/5",
            value === option && "bg-background shadow-sm hover:bg-background"
          )}
        >
          <RadioGroupItem value={option} className="mt-0.5" />
          <span className="min-w-0">
            <span className="font-medium">{capitalize(option)}</span>
            <span className="block text-[13px] text-muted-foreground">{info[option]}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  </SettingsRow>
);
