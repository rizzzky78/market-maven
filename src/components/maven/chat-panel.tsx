"use client";

import { RateLimitResponse, RefferenceDataSource } from "@/lib/types/ai";
import {
  FormEvent,
  useEffect,
  useRef,
  KeyboardEvent,
  FC,
  useCallback,
  useState,
} from "react";
import Image from "next/image";
import {
  ArrowUp,
  ChevronDown,
  Globe,
  ListEnd,
  SlidersHorizontal,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import { useShellChats } from "@/components/maven/app-shell";
import { useDebounceInput } from "@/components/hooks/use-debounced-input";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { AttachProductBadge } from "@/components/maven/attach-product";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import { AttachCompareBadge } from "@/components/maven/attach-compare";
import {
  composerMenuButtonClass,
  ModelPicker,
} from "@/components/maven/model-picker";
import { cn } from "@/lib/utils";
import { StageLabel } from "@/components/maven/stage-label";
import { RateLimit } from "@/components/maven/rate-limit-modal";
import {
  checkRateLimit,
  recordSuccessfulRequest,
} from "@/lib/agents/action/chat-service/rate-limit";

/** Data sources of product answers, in menu order. The first is the default. */
const SOURCES: {
  value: RefferenceDataSource;
  title: string;
  src: string;
  description: string;
}[] = [
  {
    value: "insight",
    title: "Insight",
    src: "/platform/insight.png",
    description: "Exact matches from across the web, global store links",
  },
  {
    value: "tokopedia",
    title: "Tokopedia",
    src: "/platform/tokopedia.png",
    description: "Live Tokopedia listings, may include near matches",
  },
  {
    value: "shopee",
    title: "Shopee",
    src: "/platform/shopee.jpeg",
    description: "Web search focused on Indonesian sellers",
  },
];

/** Round send and stop buttons: 36px with a pointer, 44px on touch. */
const roundButtonClass =
  "size-9 shrink-0 rounded-full focus-visible:ring-2 pointer-coarse:size-11";

interface ChatPanelProps {
  /** Whether the chat has no messages yet */
  isEmpty: boolean;
}

/**
 * The composer, a stacked surface: attached or compared products sit on a
 * tonal tray behind the top edge of the input card; the card holds the
 * textarea and a toolbar of ghost dropdowns (tools, source, model), the
 * usage meter and the round send or stop button.
 */
export const ChatPanel: FC<ChatPanelProps> = ({ isEmpty }) => {
  const {
    input,
    attachment,
    setInput,
    detach,
    flush,
    removeFromComparison,
    activeComparison,
    search,
    related,
    setSearch,
    setRelated,
    reffSource,
    setReffSource,
  } = useMavenStateController();
  const { value, handleChange, handleBlur, handleReset } = useDebounceInput();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (input) handleChange(input);
  }, [handleChange, input]);

  /** Grows the textarea with its content up to 240px, then it scrolls. */
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        240
      )}px`;
    }
  }, [value]);

  const { aiState, submit, stop, stage: stageProcess } = useMavenChat();
  const { isGenerating, setIsGenerating } = useAppState();
  const { refreshChats } = useShellChats();

  const [rateLimit, setRateLimit] = useState<RateLimitResponse | null>(null);
  const [isCheckingRateLimit, setIsCheckingRateLimit] = useState(false);

  const handleRemove = () => {
    setInput("");
    handleChange("");
    detach();
  };

  /** Pre-fetches the rate limit status on mount and after each message. */
  useEffect(() => {
    const fetchRateLimitStatus = async () => {
      try {
        if (aiState) {
          const status = await checkRateLimit(aiState);
          setRateLimit(status);
        }
      } catch (error) {
        console.error("Failed to pre-fetch rate limit status:", error);
      }
    };

    fetchRateLimitStatus();
  }, [aiState?.messages.length, aiState]);

  const actionSubmit = useCallback(async () => {
    try {
      setIsGenerating(true);
      setIsCheckingRateLimit(true);

      /** Fetches fresh rate limit data only when none is cached yet. */
      let rateLimitStatus = rateLimit;
      if (!rateLimitStatus) {
        rateLimitStatus = await checkRateLimit(aiState);
        setRateLimit(rateLimitStatus);
      }

      setIsCheckingRateLimit(false);

      if (!rateLimitStatus.eligible) {
        if (rateLimitStatus.reason === "RPD_LIMIT_EXCEEDED") {
          toast.error(
            `Daily request limit reached (${rateLimitStatus.limits.requestsPerDay} requests). Resets in ${rateLimitStatus.reset?.formatted}.`,
            { position: "top-center", duration: 5000 }
          );
        } else if (rateLimitStatus.reason === "CONVERSATION_LIMIT_EXCEEDED") {
          toast.error(
            `Conversation length limit reached (${rateLimitStatus.limits.conversationLength} messages). Please start a new conversation.`,
            { position: "top-center", duration: 5000 }
          );
        }
        setIsGenerating(false);
        return;
      }

      flush();
      handleReset();

      /** Resolves once the reply has finished streaming. */
      await submit({
        textInput: value.length > 0 ? value : undefined,
        attachProduct: attachment,
        productCompare: activeComparison,
      });

      /** The reply is saved before the stream closes, so the sidebar can reload it now. */
      void refreshChats();

      recordSuccessfulRequest(aiState).catch((error) => {
        console.error("Failed to record successful request:", error);
      });

      setTimeout(async () => {
        try {
          const updatedStatus = await checkRateLimit(aiState);
          setRateLimit(updatedStatus);
        } catch (error) {
          console.error("Failed to update rate limit status:", error);
        }
      }, 1000);
    } catch (error) {
      console.error("An Error occured when submitting the query!", error);
      toast.error("Couldn't send your message. Try again.", {
        position: "top-center",
      });
    } finally {
      setIsCheckingRateLimit(false);
    }
  }, [
    activeComparison,
    attachment,
    flush,
    handleReset,
    refreshChats,
    submit,
    rateLimit,
    setIsGenerating,
    value,
    aiState,
  ]);

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (isGenerating) return;
      await actionSubmit();
    },
    [actionSubmit, isGenerating]
  );

  const invalidComparison = activeComparison?.for.length === 1;
  const isButtonDisabled =
    isGenerating || value.length === 0 || invalidComparison;

  const handleKeydown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim().length === 0) return;
      (e.target as HTMLTextAreaElement).form?.requestSubmit();
    }
  };

  const dynamicPlaceholder =
    attachment !== undefined
      ? "Ask a question about this product"
      : activeComparison?.for.length
        ? "What interests you about this comparison?"
        : isEmpty
          ? "What would you like to search for?"
          : "Ask a follow-up question";

  const source = SOURCES.find((s) => s.value === reffSource) ?? SOURCES[0];
  const hasAttachment =
    !!attachment || (!!activeComparison && activeComparison.for.length > 0);

  const activeTools = Number(search) + Number(related);

  return (
    <div className="w-full" data-testid="chat-panel">
      {isGenerating && stageProcess && <StageLabel stage={stageProcess} />}
      <div className={cn("flex flex-col rounded-3xl", hasAttachment && "bg-muted")}>
        {hasAttachment && (
          <div className="flex flex-col gap-2 px-2.5 pt-2.5 pb-2">
            {attachment && (
              <AttachProductBadge
                attach={attachment.product}
                onRemove={handleRemove}
                onSubmit={actionSubmit}
              />
            )}
            {activeComparison && activeComparison.for.length > 0 && (
              <AttachCompareBadge
                compare={activeComparison}
                onRemove={removeFromComparison}
                onSubmit={actionSubmit}
              />
            )}
          </div>
        )}
        <form
          onSubmit={handleSubmit}
          className="flex w-full flex-col rounded-3xl border border-input bg-composer shadow-sm transition-[border-color,box-shadow] duration-200 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20"
        >
          <label htmlFor="text_input" className="sr-only">
            Message Maven
          </label>
          <Textarea
            id="text_input"
            data-testid="chat-input"
            ref={textareaRef}
            name="text_input"
            rows={1}
            className="max-h-60 min-h-14 resize-none overflow-y-auto border-0 bg-transparent px-4 pt-4 pb-2 text-base leading-relaxed shadow-none placeholder:text-muted-foreground focus-visible:ring-0 md:text-[15px] dark:bg-transparent"
            placeholder={dynamicPlaceholder}
            spellCheck={true}
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeydown}
          />
          <div className="flex items-center gap-2 px-2 pb-2">
            <div className="flex min-w-0 flex-1 items-center gap-0.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={cn(composerMenuButtonClass, activeTools > 0 && "text-foreground")}
                    aria-label={activeTools > 0 ? `Tools, ${activeTools} on` : "Tools"}
                    data-testid="composer-tools"
                  >
                    <SlidersHorizontal className="size-4" aria-hidden />
                    <span className="hidden sm:inline">Tools</span>
                    {activeTools > 0 && (
                      <span
                        className="flex size-4 items-center justify-center rounded-full bg-foreground text-[10px] leading-none font-semibold text-background tabular-nums"
                        aria-hidden
                      >
                        {activeTools}
                      </span>
                    )}
                    <ChevronDown className="size-3.5 opacity-70" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="top" className="w-64">
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                    Tools for your next message
                  </DropdownMenuLabel>
                  <DropdownMenuCheckboxItem
                    checked={search}
                    onCheckedChange={(checked) => setSearch(checked === true)}
                    disabled={isGenerating}
                    aria-pressed={search}
                    data-testid="search-button"
                    className="items-start py-2"
                  >
                    <span className="flex flex-col">
                      <span className="flex items-center gap-2">
                        <Globe className="size-4" aria-hidden />
                        Search
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Pull extra data from the web; richer but slower
                      </span>
                    </span>
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuCheckboxItem
                    checked={related}
                    onCheckedChange={(checked) => setRelated(checked === true)}
                    disabled={isGenerating}
                    aria-pressed={related}
                    data-testid="related-button"
                    className="items-start py-2"
                  >
                    <span className="flex flex-col">
                      <span className="flex items-center gap-2">
                        <ListEnd className="size-4" aria-hidden />
                        Related
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Suggest follow-up questions after each answer
                      </span>
                    </span>
                  </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={composerMenuButtonClass}
                    aria-label={`Source: ${source.title}`}
                    data-testid="source-select"
                  >
                    {/** Marketplace logos ship on white, so the well stays white in every theme. */}
                    <Image
                      src={source.src}
                      alt=""
                      width={16}
                      height={16}
                      className="size-4 rounded-full bg-white object-contain"
                    />
                    <span className="hidden sm:inline">{source.title}</span>
                    <ChevronDown className="size-3.5 opacity-70" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="top" className="w-72">
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                    Source of product answers
                  </DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={reffSource}
                    onValueChange={(next) =>
                      setReffSource(next as RefferenceDataSource)
                    }
                  >
                    {SOURCES.map((option) => (
                      <DropdownMenuRadioItem
                        key={option.value}
                        value={option.value}
                        className="py-2"
                      >
                        <span className="flex items-center gap-2.5">
                          {/** Marketplace logos ship on white, so the well stays white in every theme. */}
                          <Image
                            src={option.src}
                            alt=""
                            width={20}
                            height={20}
                            className="size-5 shrink-0 rounded-sm bg-white object-contain p-px"
                          />
                          <span className="flex flex-col">
                            <span>{option.title}</span>
                            <span className="text-xs text-muted-foreground">
                              {option.description}
                            </span>
                          </span>
                        </span>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <ModelPicker className="shrink" />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {rateLimit && (
                <RateLimit
                  data={rateLimit}
                  isCheckingRateLimit={isCheckingRateLimit}
                />
              )}
              {isGenerating ? (
                <Button
                  key="stop"
                  size={"icon"}
                  className={cn(roundButtonClass, "bg-brand text-brand-foreground hover:bg-brand/90")}
                  type={"button"}
                  onClick={() => stop()}
                  aria-label="Stop generating"
                  data-testid="stop-button"
                >
                  <Square className="size-3 fill-current" aria-hidden />
                </Button>
              ) : (
                <Button
                  key="send"
                  size={"icon"}
                  className={cn(
                    roundButtonClass,
                    "bg-brand text-brand-foreground hover:bg-brand/90 disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
                  )}
                  type={"submit"}
                  disabled={isButtonDisabled}
                  aria-label="Send message"
                  data-testid="send-button"
                >
                  <ArrowUp className="size-4" aria-hidden />
                </Button>
              )}
            </div>
          </div>
        </form>
      </div>
      {!isEmpty && (
        <p className="mt-2 text-center text-xs text-pretty text-muted-foreground">
          Maven can make mistakes. Check prices and stock at the store before
          buying.
        </p>
      )}
    </div>
  );
};
