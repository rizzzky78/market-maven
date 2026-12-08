"use client";

import { type FC, useCallback, useRef, useState } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { Inquiry } from "@/lib/agents/schema/inquiry";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Loader,
  MessageCircleQuestion,
  SkipForward,
} from "lucide-react";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useDebounceInput } from "../hooks/use-debounced-input";
import { useMavenStateController } from "../hooks/maven-state-controller";
import type { InquiryResponse } from "@/lib/types/ai";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const staggerChildren = {
  visible: { transition: { staggerChildren: 0.1 } },
};

interface InquiryProps {
  inquiry: Inquiry;
}

export const UserInquiry: FC<InquiryProps> = ({ inquiry }) => {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Whether the inquiry was already submitted */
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

  // Form validation variables
  const hasValidSelection = selectedOptions.length > 0;
  const hasValidInput =
    !inquiry.allowsInput ||
    (inquiry.allowsInput && inputValue.trim().length > 0);
  const isFormValid = hasValidSelection && hasValidInput;

  // Common disable conditions for both buttons
  const areButtonsDisabled =
    !!attachment ||
    !!activeComparison ||
    isGenerating ||
    isSubmitting ||
    hasSubmitted;

  // Button disable states
  const isSubmitDisabled = areButtonsDisabled || !isFormValid;
  const isSkipDisabled = areButtonsDisabled;

  const handleOptionChange = (value: string) => {
    if (!inquiry.isMultiSelection) {
      setSelectedOptions([value]);
    } else {
      setSelectedOptions((prev) =>
        prev.includes(value)
          ? prev.filter((item) => item !== value)
          : [...prev, value]
      );
    }
  };

  const submitInquiryResponse = useCallback(
    async (payload: InquiryResponse) => {
      // Send the message and wait for the reply to finish
      await submit({ inquiryResponse: payload });

      // Clean up
      flush();
      handleReset();
    },
    [flush, handleReset, submit]
  );

  const handleSubmit = async () => {
    if (isSubmitDisabled) return;

    try {
      setIsSubmitting(true);
      setHasSubmitted(true); // Mark as submitted to prevent resubmission

      await submitInquiryResponse({
        question: inquiry.question,
        selected: selectedOptions,
        input: inquiry.allowsInput
          ? inputValue.length > 0
            ? inputValue
            : null
          : null,
      });

      // Reset form
      setSelectedOptions([]);
      setInputValue("");
    } catch (error) {
      console.error("Error submitting form:", error);
      setHasSubmitted(false); // Reset on error to allow retry
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    if (isSkipDisabled) return;

    try {
      setIsSubmitting(true);
      setHasSubmitted(true); // Mark as submitted to prevent resubmission

      await submitInquiryResponse({ skipped: true });
      setSelectedOptions([]);
      setInputValue("");
    } catch (error) {
      console.error("Error skipping inquiry:", error);
      setHasSubmitted(false); // Reset on error to allow retry
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div ref={optionsRef} className="pt-10">
      <div className="absolute ml-6 -mt-3">
        <div className="bg-secondary text-secondary-foreground w-fit rounded-xl p-1 px-3 flex items-center">
          <MessageCircleQuestion className="size-4 mr-1" />
          <p className="text-xs font-semibold">Inquiry</p>
        </div>
      </div>
      <div className="w-full mx-auto border rounded-2xl">
        <CardContent className="mt-3">
          <h3 className="pt-6 font-semibold ml-2">
            {inquiry.question}
          </h3>
          <Separator className="my-3" />
          {!inquiry.isMultiSelection ? (
              <div className="ml-2">
                <RadioGroup
                  onValueChange={handleOptionChange}
                  value={selectedOptions[0]}
                  className="-space-y-1"
                >
                  {inquiry.options.map((option) => (
                    <div
                      key={option.value}
                      data-option
                      className="flex items-center space-x-2"
                    >
                      <RadioGroupItem value={option.value} id={option.value} />
                      <Label
                        htmlFor={option.value}
                        className="text-sm font-normal"
                      >
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            ) : (
              <div className="space-y-1 ml-2">
                {inquiry.options.map((option) => (
                  <div
                    key={option.value}
                    data-option
                    className="flex items-center space-x-2"
                  >
                    <Checkbox
                      id={option.value}
                      checked={selectedOptions.includes(option.value)}
                      onCheckedChange={() => handleOptionChange(option.value)}
                    />
                    <Label
                      htmlFor={option.value}
                      className="text-sm font-normal"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
            )}
          {inquiry.allowsInput && (
            <div className="mt-4 ml-2">
              <Label
                htmlFor="additionalInput"
                className="font-normal text-sm mb-1 block"
              >
                {inquiry.inputLabel || "Additional Information"}
              </Label>
              <Input
                id="additionalInput"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={inquiry.inputPlaceholder}
                className="w-full rounded-xl" />
            </div>
          )}
          <div className="flex justify-end mt-3">
            <div>
              <Button
                variant="outline"
                className="rounded-xl font-normal flex items-center mr-2"
                onClick={handleSkip}
                disabled={isSkipDisabled}
              >
                <span className="-mr-1">Skip</span>
                <SkipForward className="size-4 shrink-0" />
              </Button>
            </div>
            <div>
              <Button
                variant="outline"
                className="rounded-xl font-normal flex items-center"
                onClick={handleSubmit}
                disabled={isSubmitDisabled}
              >
                <span className="-mr-1">Submit</span>
                {isSubmitting ? (
                  <Loader className="size-4 shrink-0" />
                ) : (
                  <ArrowRight className="size-4 shrink-0" />
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </div>
    </div>
  );
};

export const UserInquiryShared: FC<InquiryProps> = ({ inquiry }) => {
  return (
    <div className="pt-10">
      <div className="absolute ml-6 -mt-3">
        <div className="bg-secondary text-secondary-foreground w-fit rounded-xl p-1 px-3 flex items-center">
          <MessageCircleQuestion className="size-4 mr-1" />
          <p className="text-xs font-semibold">Inquiry</p>
        </div>
      </div>
      <div className="w-full mx-auto border rounded-2xl">
        <CardContent className="mt-3">
          <h3 className="pt-6 font-semibold ml-2">
            {inquiry.question}
          </h3>
          <Separator className="my-3" />
          {!inquiry.isMultiSelection ? (
              <div className="ml-2">
                <RadioGroup disabled className="-space-y-1">
                  {inquiry.options.map((option) => (
                    <div
                      key={option.value}
                      className="flex items-center space-x-2"
                    >
                      <RadioGroupItem
                        value={option.value}
                        id={option.value}
                        disabled
                      />
                      <Label
                        htmlFor={option.value}
                        className="text-sm font-normal"
                      >
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            ) : (
              <div className="space-y-1 ml-2">
                {inquiry.options.map((option) => (
                  <div
                    key={option.value}
                    className="flex items-center space-x-2"
                  >
                    <Checkbox id={option.value} disabled />
                    <Label
                      htmlFor={option.value}
                      className="text-sm font-normal"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
            )}
          {inquiry.allowsInput && (
            <div className="mt-4 ml-2">
              <Label
                htmlFor="additionalInput"
                className="font-normal text-sm mb-1 block"
              >
                {inquiry.inputLabel || "Additional Information"}
              </Label>
              <Input
                id="additionalInput"
                placeholder={inquiry.inputPlaceholder}
                className="w-full rounded-xl"
                disabled
              />
            </div>
          )}
          <div className="flex justify-end mt-3">
            <div>
              <Button
                variant="outline"
                className="rounded-xl font-normal flex items-center mr-2"
                disabled
              >
                <span className="-mr-1">Skip</span>
                <SkipForward className="size-4 shrink-0" />
              </Button>
            </div>
            <div>
              <Button
                variant="outline"
                className="rounded-xl font-normal flex items-center"
                disabled
              >
                <span className="-mr-1">Submit</span>
                <ArrowRight className="size-4 shrink-0" />
              </Button>
            </div>
          </div>
        </CardContent>
      </div>
    </div>
  );
};
