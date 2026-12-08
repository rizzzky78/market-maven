"use client";

import { FC, useState } from "react";
import { Check, Copy, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readStreamed, cn } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import type { FeedbackValue } from "@/lib/service/chat-feedback";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import { ErrorMessage } from "./error-message";
import { StreamMarkdown } from "./markdown";

const actionClass =
  "size-11 rounded-full text-muted-foreground hover:text-foreground md:size-8";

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
        <ThumbsUp className={cn("size-4", current === "like" && "fill-current")} />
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
        <ThumbsDown className={cn("size-4", current === "dislike" && "fill-current")} />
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
 * Assistant prose, unboxed, with its action row (copy, feedback). The row is
 * revealed on hover with a pointer and always visible on touch.
 */
const MessageBody: FC<MessageBodyProps> = ({ text, streaming, messageId }) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group w-full" data-testid="assistant-message">
      <StreamMarkdown className="selection:bg-brand/20" streaming={streaming}>
        {text}
      </StreamMarkdown>
      {text && !streaming && (
        <div className="mt-1 -ml-2 flex items-center gap-0.5 transition-opacity duration-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-within:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className={actionClass}
            onClick={copyToClipboard}
            aria-label={copied ? "Copied" : "Copy response"}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          </Button>
          {messageId && <MessageFeedback messageId={messageId} />}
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
