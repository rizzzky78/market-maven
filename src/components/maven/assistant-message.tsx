"use client";

import { FC, useState } from "react";
import { Check, Copy, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readStreamed, cn } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import type { FeedbackValue } from "@/lib/service/chat-feedback";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import { ErrorMessage } from "./error-message";
import { MessageTime, useTurnMeta } from "./assistant-turn";
import { StreamMarkdown } from "./markdown";

/** Action buttons: 32px with a pointer, 44px on touch. */
const actionClass =
  "size-8 rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 pointer-coarse:size-11";

/** Thumbs up and down of one saved reply; only rendered inside a chat. */
const MessageFeedback: FC<{ messageId: string }> = ({ messageId }) => {
  const { feedback, rate } = useMavenChat();
  const current = feedback[messageId];

  const toggle = (value: FeedbackValue) =>
    void rate(messageId, current === value ? null : value);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className={cn(actionClass, current === "like" && "text-brand hover:text-brand")}
        onClick={() => toggle("like")}
        aria-label="Good response"
        aria-pressed={current === "like"}
        data-testid="feedback-like"
      >
        <ThumbsUp className={cn("size-4", current === "like" && "fill-current")} aria-hidden />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={cn(actionClass, current === "dislike" && "text-brand hover:text-brand")}
        onClick={() => toggle("dislike")}
        aria-label="Bad response"
        aria-pressed={current === "dislike"}
        data-testid="feedback-dislike"
      >
        <ThumbsDown className={cn("size-4", current === "dislike" && "fill-current")} aria-hidden />
      </Button>
    </>
  );
};

interface MessageBodyProps {
  text: string;
  /** Shows the caret and hides the actions until the reply is complete. */
  streaming?: boolean;
  /** Saved message id; enables feedback. Absent on shared pages and while streaming. */
  messageId?: string;
}

/**
 * Assistant prose, unboxed, then its metadata and action row: the time and
 * model of a live turn (always visible), copy and feedback (revealed on
 * hover or focus with a pointer, always visible on touch).
 */
const MessageBody: FC<MessageBodyProps> = ({ text, streaming, messageId }) => {
  const [copied, setCopied] = useState(false);
  const meta = useTurnMeta();

  const copyToClipboard = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group flex w-full flex-col" data-testid="assistant-message">
      <StreamMarkdown className="selection:bg-brand/20" streaming={streaming}>
        {text}
      </StreamMarkdown>
      {text && !streaming && (
        <div className="mt-1.5 flex min-h-8 flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {meta && (
            <p className="flex items-center gap-1.5">
              <MessageTime time={meta.time} />
              <span aria-hidden>·</span>
              <span className="max-w-48 truncate">{meta.model}</span>
            </p>
          )}
          <div
            className={cn(
              "flex items-center gap-0.5 transition-opacity duration-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-within:opacity-100",
              !meta && "-ml-2"
            )}
          >
            <Button
              variant="ghost"
              size="icon"
              className={actionClass}
              onClick={copyToClipboard}
              aria-label={copied ? "Copied" : "Copy response"}
            >
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </Button>
            {messageId && <MessageFeedback messageId={messageId} />}
          </div>
        </div>
      )}
    </div>
  );
};

interface MessageProps {
  content: string;
  /** Saved message id, passed only inside a chat (never on shared pages). */
  messageId?: string;
}

export const AssistantMessage: FC<MessageProps> = ({ content, messageId }) => (
  <MessageBody text={content} messageId={messageId} />
);

interface StreamMessageProps {
  content: Streamed<string>;
}

export const StreamAssistantMessage: FC<StreamMessageProps> = ({ content }) => {
  const [data, error, streaming] = readStreamed(content);

  if (error) {
    return (
      <ErrorMessage
        errorName="Couldn't finish the response"
        reason="The answer stopped streaming because of a server error. Try sending your message again."
      />
    );
  }

  return <MessageBody text={data ?? ""} streaming={streaming} />;
};
