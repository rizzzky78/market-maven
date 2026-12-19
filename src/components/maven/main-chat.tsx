"use client";

import { FC, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import { ArrowDown, Sparkles } from "lucide-react";
import { useMavenChat } from "@/lib/utility/provider/chat-provider";
import { mapUIState } from "@/components/custom/ui-mapper";
import { useStickToBottom } from "@/components/hooks/use-stick-to-bottom";
import { Button } from "@/components/ui/button";
import {
  DURATION,
  Flip,
  prefersReducedMotion,
} from "@/lib/motion/gsap";
import { cn } from "@/lib/utils";
import { AppHeader } from "./app-header";
import { useShellChats } from "./app-shell";
import { ChatMessages } from "./chat-messages";
import { ChatPanel } from "./chat-panel";
import { QuickActionButton } from "./quick-action";
import { ShareButton } from "./share-button";
import { conversationGridClass } from "./wide-view";

type ChatProps = {
  id?: string;
  query?: string;
  /** First name of the signed-in user, for the empty-chat greeting. */
  firstName?: string;
};

/**
 * One chat page: header, the conversation in its own scroll container and
 * the composer pinned below it, both in one centered 48rem column. An empty
 * chat centers a greeting (eyebrow and question), the composer and a row of
 * suggestions (scrolling when the viewport is too short); the first message
 * moves the composer down.
 */
export const Chat: FC<ChatProps> = ({ id, query, firstName }) => {
  const path = usePathname();
  const { chats } = useShellChats();
  const { history, messages } = useMavenChat();
  const historyUI = useMemo(() => mapUIState(history), [history]);
  const messageCount = historyUI.length + messages.length;
  const { scrollRef, contentRef, isAtBottom, isScrolled, scrollToBottom } =
    useStickToBottom();

  useEffect(() => {
    if (!path.includes(`chat/c/`) && messageCount === 1) {
      window.history.replaceState({}, "", `/chat/c/${id}`);
    }
  }, [id, path, query, messageCount]);

  /** A sent message always brings the conversation back to the latest reply. */
  useEffect(() => {
    if (messages.length > 0) scrollToBottom();
  }, [messages.length, scrollToBottom]);

  const selectedChat = chats.find((c) => c.chatId === id);
  const isEmpty = messageCount === 0;

  /**
   * Composer position captured right before the first submit (form submit or
   * quick action click), replayed as a Flip once the layout has switched.
   */
  const composerRef = useRef<HTMLDivElement>(null);
  const composerState = useRef<Flip.FlipState | null>(null);
  const captureComposer = () => {
    if (isEmpty && composerRef.current) {
      composerState.current = Flip.getState(composerRef.current);
    }
  };

  useLayoutEffect(() => {
    const state = composerState.current;
    if (isEmpty || !state) return;
    composerState.current = null;
    if (prefersReducedMotion()) return;
    const tween = Flip.from(state, {
      duration: DURATION.slow,
      ease: "maven.inOut",
    });
    return () => {
      tween.kill();
    };
  }, [isEmpty]);

  return (
    <div className="flex h-dvh min-h-0 flex-col">
      <AppHeader
        title={selectedChat?.title ?? "New chat"}
        bordered={isScrolled}
        data-testid="chat-header"
        actions={
          selectedChat && (
            <ShareButton
              title="Chat"
              subtitle={selectedChat.title}
              callId={selectedChat.chatId}
              type={"public-chat"}
            />
          )
        }
      />
      <div
        ref={scrollRef}
        className={cn(
          "relative min-h-0 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]",
          isEmpty ? "hidden" : "flex-1"
        )}
      >
        <div
          ref={contentRef}
          className={cn(
            conversationGridClass,
            "px-4 pt-6 pb-10 md:px-6 md:pt-10"
          )}
          data-testid="chat-messages"
        >
          <ChatMessages history={historyUI} messages={messages} />
        </div>
      </div>
      <div
        className={cn(
          "relative flex flex-col px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6",
          isEmpty &&
            "min-h-0 flex-1 justify-center-safe overflow-y-auto pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:pb-[10dvh]"
        )}
        onSubmitCapture={captureComposer}
        onClickCapture={captureComposer}
      >
        {isEmpty && (
          <div className="mx-auto mb-6 w-full max-w-3xl px-1 md:mb-8">
            <p className="flex items-center gap-2 text-base font-medium text-foreground">
              <Sparkles className="size-4 shrink-0" aria-hidden />
              {firstName ? `Hi, ${firstName}` : "Hi there"}
            </p>
            <h2 className="mt-2 text-[32px] leading-tight font-normal tracking-tight text-balance text-foreground md:text-[40px]">
              What are you shopping for?
            </h2>
          </div>
        )}
        {!isEmpty && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => scrollToBottom()}
            aria-label="Scroll to latest message"
            aria-hidden={isAtBottom}
            tabIndex={isAtBottom ? -1 : 0}
            data-testid="scroll-to-latest"
            className={cn(
              "absolute -top-14 left-1/2 z-10 size-10 -translate-x-1/2 rounded-full bg-surface-raised shadow-sm transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
              isAtBottom
                ? "pointer-events-none translate-y-2 opacity-0"
                : "translate-y-0 opacity-100"
            )}
          >
            <ArrowDown className="size-4" />
          </Button>
        )}
        <div ref={composerRef} className="mx-auto w-full max-w-3xl">
          <ChatPanel isEmpty={isEmpty} />
        </div>
        {isEmpty && (
          <div className="mx-auto w-full max-w-3xl">
            <QuickActionButton />
          </div>
        )}
      </div>
    </div>
  );
};
