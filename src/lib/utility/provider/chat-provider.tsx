"use client";

import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { useModelPickerStore } from "@/components/hooks/model-picker-store";
import { toUnifiedUserMessage } from "@/lib/agents/action/mutator/mutate-messages";
import {
  AIState,
  ChatRequestBody,
  MavenUIMessage,
  MessageProperty,
  PayloadData,
} from "@/lib/types/ai";
import { useAppState } from "@/lib/utility/provider/app-state-provider";
import {
  setMessageFeedback,
  type ChatFeedbackMap,
  type FeedbackValue,
} from "@/lib/service/chat-feedback";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  createContext,
  FC,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";

type MavenChatContextValue = {
  /** Messages saved before this page load, rendered by `mapUIState`. */
  history: AIState;
  /** Messages sent and streamed since this page load. */
  messages: MavenUIMessage[];
  /** Current `process` of the reply being generated. */
  stage: string;
  /** Sends a message with the current Search / Related / Source options. */
  submit: (payload: PayloadData) => Promise<void>;
  /** Stops the reply being generated; the server aborts its work too. */
  stop: () => Promise<void>;
  /** History plus the live user messages, for the rate limit checks. */
  aiState: AIState;
  /** The user's thumbs up or down per saved assistant message id. */
  feedback: ChatFeedbackMap;
  /** Sets or clears (`null`) the feedback on a saved assistant message. */
  rate: (messageId: string, value: FeedbackValue | null) => Promise<void>;
};

const MavenChatContext = createContext<MavenChatContextValue | null>(null);

type MavenChatProviderProps = {
  chatId: string;
  username: string;
  initialMessages: MessageProperty[];
  /** Feedback already given in this chat, loaded with the page. */
  initialFeedback?: ChatFeedbackMap;
  children: ReactNode;
};

/**
 * Holds one chat: its saved history and the `useChat` session streaming
 * replies from `POST /api/chat`. Only the new message is sent; the server
 * reads the history from the database.
 */
export const MavenChatProvider: FC<MavenChatProviderProps> = ({
  chatId,
  username,
  initialMessages,
  initialFeedback,
  children,
}) => {
  const { setIsGenerating } = useAppState();
  const { search, related, reffSource } = useMavenStateController();
  const [stage, setStage] = useState("");
  const [feedback, setFeedback] = useState<ChatFeedbackMap>(
    () => initialFeedback ?? {}
  );

  const { messages, sendMessage, status, stop } = useChat<MavenUIMessage>({
    id: chatId,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ id, body }) => ({
        body: { ...body, chatId: id },
      }),
    }),
    onData: (part) => {
      if (part.type === "data-generation") setStage(part.data.process);
    },
    onError: (error) => {
      console.error("An Error occured when submitting the query!", error);
      toast.error("Error When Submitting the Query!", {
        description: error.message,
        position: "top-center",
        /** Sonner ships unlayered styles, so the token classes are marked important. */
        className:
          "rounded-xl! border-border! bg-surface-raised! text-foreground! [&_[data-description]]:text-muted-foreground! [&_[data-icon]]:text-destructive!",
      });
    },
  });

  useEffect(() => {
    setIsGenerating(status === "submitted" || status === "streaming");
  }, [setIsGenerating, status]);

  // Leaving the chat (new chat, another chat) stops its running reply.
  useEffect(() => () => void stop(), [stop]);

  const submit = useCallback(
    async (payload: PayloadData) => {
      /** Read at send time, so a pick made while this chat is open applies to the next message. */
      const modelOverride = useModelPickerStore.getState().selection ?? undefined;
      const body: Omit<ChatRequestBody, "chatId"> = {
        payload,
        requestOption: { onRequest: { search, related, reffSource } },
        modelOverride,
      };

      await sendMessage(
        {
          parts: [{ type: "data-user", data: toUnifiedUserMessage(payload) }],
        },
        { body }
      );
    },
    [reffSource, related, search, sendMessage]
  );

  /** Optimistic: the thumb flips at once and rolls back if saving fails. */
  const rate = useCallback(
    async (messageId: string, value: FeedbackValue | null) => {
      let previous: FeedbackValue | undefined;
      setFeedback((current) => {
        previous = current[messageId];
        const next = { ...current };
        if (value) next[messageId] = value;
        else delete next[messageId];
        return next;
      });
      const result = await setMessageFeedback({ chatId, messageId, value });
      if (result.ok) return;
      setFeedback((current) => {
        const next = { ...current };
        if (previous) next[messageId] = previous;
        else delete next[messageId];
        return next;
      });
      toast.error(result.error, { position: "top-center" });
    },
    [chatId]
  );

  const history = useMemo(
    () => ({ chatId, username, messages: initialMessages }),
    [chatId, initialMessages, username]
  );

  // Only the roles are counted, so it changes per message, not per chunk.
  const messageRoles = messages.map((m) => m.role).join();
  const aiState = useMemo(
    () => ({
      ...history,
      messages: [
        ...history.messages,
        ...messageRoles
          .split(",")
          .filter(Boolean)
          .map((role, i) => ({
            id: `live-${i}`,
            role: role as MessageProperty["role"],
            content: "",
          })),
      ],
    }),
    [history, messageRoles]
  );

  const value = useMemo(
    () => ({ history, messages, stage, submit, stop, aiState, feedback, rate }),
    [aiState, feedback, history, messages, rate, stage, stop, submit]
  );

  return (
    <MavenChatContext.Provider value={value}>
      {children}
    </MavenChatContext.Provider>
  );
};

/**
 * Access to the current chat. Throws outside `MavenChatProvider`.
 */
export const useMavenChat = (): MavenChatContextValue => {
  const context = useContext(MavenChatContext);
  if (!context) {
    throw new Error("useMavenChat must be used within a MavenChatProvider");
  }
  return context;
};
