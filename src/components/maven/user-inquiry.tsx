"use client";

import { type FC, ReactNode, RefObject, useCallback, useId, useRef, useState } from "react";
import { ArrowRight, Loader, MessageCircleQuestion } from "lucide-react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Inquiry } from "@/lib/agents/schema/inquiry";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useDebounceInput } from "@/components/hooks/use-debounced-input";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import type { InquiryResponse } from "@/lib/types/ai";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import {
  ghostActionClass,
  primaryActionClass,
  TileLabel,
  tileClass,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/**
 * Option row: an inset well inside the card (page fill, no border); the
 * checked one gets the brand ring.
 */
const optionClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-background px-3 py-2 text-sm font-normal transition-colors duration-100 hover:bg-background/60 has-[[data-state=checked]]:ring-2 has-[[data-state=checked]]:ring-brand has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60";

interface InquiryCardProps {
  inquiry: Inquiry;
  selected: string[];
  onToggle?: (value: string) => void;
  input: string;
  onInput?: (value: string) => void;
  disabled?: boolean;
  actions: ReactNode;
  optionsRef?: RefObject<HTMLDivElement | null>;
}

/**
 * The clarifying question as one card: the question, its options as
 * selectable rows (one or many), an optional free-text field, then Skip
 * and the primary Submit action.
 */
const InquiryCard: FC<InquiryCardProps> = ({
  inquiry,
  selected,
  onToggle,
  input,
  onInput,
  disabled,
  actions,
  optionsRef,
}) => {
  const id = useId();
  const questionId = `${id}-question`;
  const optionId = (index: number) => `${id}-option-${index}`;

  return (
    <section
      className={cn(tileClass, "flex flex-col gap-4")}
      aria-labelledby={questionId}
    >
      <TileLabel
        icon={MessageCircleQuestion}
        meta={inquiry.isMultiSelection ? "Pick any" : "Pick one"}
      >
        Maven needs a detail
      </TileLabel>
      <h3
        id={questionId}
        className="text-base font-semibold tracking-tight md:text-lg"
      >
        {inquiry.question}
      </h3>

      <div ref={optionsRef}>
        {inquiry.isMultiSelection ? (
          <div
            role="group"
            aria-labelledby={questionId}
            className="grid gap-2 sm:grid-cols-2"
          >
            {inquiry.options.map((option, index) => (
              <Label key={option.value} data-option htmlFor={optionId(index)} className={optionClass}>
                <Checkbox
                  id={optionId(index)}
                  checked={selected.includes(option.value)}
                  onCheckedChange={() => onToggle?.(option.value)}
                  disabled={disabled}
                />
                {option.label}
              </Label>
            ))}
          </div>
        ) : (
          <RadioGroup
            aria-labelledby={questionId}
            value={selected[0] ?? ""}
            onValueChange={(value) => onToggle?.(value)}
            disabled={disabled}
            className="grid gap-2 sm:grid-cols-2"
          >
            {inquiry.options.map((option, index) => (
              <Label key={option.value} data-option htmlFor={optionId(index)} className={optionClass}>
                <RadioGroupItem value={option.value} id={optionId(index)} />
                {option.label}
              </Label>
            ))}
          </RadioGroup>
        )}
      </div>

      {inquiry.allowsInput && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-input`} className="text-[13px] font-medium">
            {inquiry.inputLabel || "Additional information"}
          </Label>
          <Input
            id={`${id}-input`}
            value={input}
            onChange={(event) => onInput?.(event.target.value)}
            placeholder={inquiry.inputPlaceholder}
            disabled={disabled}
            className="h-10 rounded-xl bg-background shadow-none pointer-coarse:h-11"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>
    </section>
  );
};


interface InquiryProps {
  inquiry: Inquiry;
}

export const UserInquiry: FC<InquiryProps> = ({ inquiry }) => {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Whether the inquiry was already answered or skipped. */
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);
  useStaggerIn(optionsRef, {
    selector: "[data-option]",
    count: inquiry.options.length,
    channel: "inquiry",
  });
  const { isGenerating } = useAppState();
  const { attachment, activeComparison, flush } = useMavenStateController();
  const { handleReset } = useDebounceInput();
  const { submit } = useMavenChat();

  /** The free-text field is extra detail the user can add, never required. */
  const isFormValid = selectedOptions.length > 0;

  const locked =
    !!attachment ||
    !!activeComparison ||
    isGenerating ||
    isSubmitting ||
    hasSubmitted;

  const handleOptionChange = (value: string) => {
    if (!inquiry.isMultiSelection) {
      setSelectedOptions([value]);
      return;
    }
    setSelectedOptions((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value]
    );
  };

  const respond = useCallback(
    async (payload: InquiryResponse) => {
      setIsSubmitting(true);
      /** Marked first so a second click cannot send it again. */
      setHasSubmitted(true);
      try {
        await submit({ inquiryResponse: payload });
        flush();
        handleReset();
        setSelectedOptions([]);
        setInputValue("");
      } catch (error) {
        console.error("Error answering inquiry:", error);
        setHasSubmitted(false);
      } finally {
        setIsSubmitting(false);
      }
    },
    [flush, handleReset, submit]
  );

  const handleSubmit = () => {
    if (locked || !isFormValid) return;
    void respond({
      question: inquiry.question,
      selected: selectedOptions,
      input: inquiry.allowsInput && inputValue.trim().length > 0 ? inputValue.trim() : null,
    });
  };

  const handleSkip = () => {
    if (locked) return;
    void respond({ skipped: true });
  };

  return (
    <InquiryCard
      inquiry={inquiry}
      selected={selectedOptions}
      onToggle={handleOptionChange}
      input={inputValue}
      onInput={setInputValue}
      disabled={hasSubmitted}
      optionsRef={optionsRef}
      actions={
        <>
          <Button
            className={ghostActionClass}
            onClick={handleSkip}
            disabled={locked}
          >
            Skip
          </Button>
          <Button
            className={cn(primaryActionClass, "px-5")}
            onClick={handleSubmit}
            disabled={locked || !isFormValid}
          >
            Submit
            {isSubmitting ? (
              <Loader className="animate-spin motion-reduce:animate-none" aria-hidden />
            ) : (
              <ArrowRight aria-hidden />
            )}
          </Button>
        </>
      }
    />
  );
};

/**
 * Read-only inquiry: one restored from history that a later message already
 * answered, or any inquiry of a shared chat. It keeps the question and its
 * options for context and states the outcome in place of the actions.
 */
export const UserInquiryReadOnly: FC<InquiryProps & { answered: boolean }> = ({
  inquiry,
  answered,
}) => (
  <InquiryCard
    inquiry={inquiry}
    selected={[]}
    input=""
    disabled
    actions={
      <p className="text-xs text-muted-foreground">
        {answered ? "Answered below" : "Not answered"}
      </p>
    }
  />
);
