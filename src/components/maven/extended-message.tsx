"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FC, ReactNode, useEffect, useState } from "react";
import { Markdown } from "@/components/maven/markdown";
import { ScrollArea } from "@/components/ui/scroll-area";
import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { Loader2, Telescope } from "lucide-react";
import { ErrorMessage } from "@/components/maven/error-message";

interface DeepSearchTileProps {
  title: string;
  pending?: boolean;
  defaultOpen?: boolean;
  /** Height of the scrolling body, in Tailwind units. */
  bodyClassName: string;
  content: string;
  tavilyAnswer?: string;
}

/**
 * Collapsible tonal card of a deep search: label row with icon, title and
 * status, then the findings in their own scroll area.
 */
const DeepSearchTile: FC<DeepSearchTileProps> = ({
  title,
  pending,
  defaultOpen,
  bodyClassName,
  content,
  tavilyAnswer,
}) => (
  <Accordion
    type="single"
    collapsible
    defaultValue={defaultOpen ? "deep-search" : undefined}
    className="w-full rounded-2xl bg-muted/60 text-foreground"
  >
    <AccordionItem value="deep-search" className="border-b-0">
      <AccordionTrigger className="min-h-11 gap-2 rounded-2xl px-4 py-3 text-sm font-medium hover:no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {pending ? (
            <Loader2
              className="size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden
            />
          ) : (
            <Telescope className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          )}
          <span className="line-clamp-1 text-left">{title}</span>
          {pending && (
            <span className="ml-auto shrink-0 text-xs font-normal text-muted-foreground">
              Searching
            </span>
          )}
        </span>
      </AccordionTrigger>
      <AccordionContent className="px-1.5 pb-1.5">
        <ScrollArea className={`${bodyClassName} rounded-xl bg-background`}>
          <div className="flex flex-col gap-3 px-4 py-3 text-foreground/90">
            <Markdown className="text-sm md:text-sm">{content}</Markdown>
            {tavilyAnswer && <Answer>{tavilyAnswer}</Answer>}
          </div>
        </ScrollArea>
      </AccordionContent>
    </AccordionItem>
  </Accordion>
);

/** Short answer of the search provider, set apart from the findings. */
const Answer: FC<{ children: ReactNode }> = ({ children }) => (
  <p className="rounded-xl bg-muted px-3 py-2 text-sm leading-relaxed text-pretty">
    {children}
  </p>
);

interface ExtendedMessageProps {
  content: string;
  tavilyAnswer?: string;
}

export const ExtendedMessage: FC<ExtendedMessageProps> = ({
  content,
  tavilyAnswer,
}) => (
  <DeepSearchTile
    title="Deep search"
    bodyClassName="h-56"
    content={content}
    tavilyAnswer={tavilyAnswer}
  />
);

interface StreamExtendedMessageProps {
  tavilyAnswer?: string;
  content: Streamed<string>;
  title?: string;
}

export const StreamExtendedMessage: FC<StreamExtendedMessageProps> = ({
  content,
  tavilyAnswer,
  title,
}) => {
  const [raw, error, pending] = readStreamed(content);
  const [text, setText] = useState("");

  useEffect(() => {
    if (raw) setText(raw);
  }, [raw]);

  if (error) {
    return (
      <ErrorMessage
        errorName="Couldn't finish the deep search"
        reason="The search results stopped streaming because of a server error."
        raw={{ trace: raw }}
      />
    );
  }

  return (
    <DeepSearchTile
      title={title ?? "Deep search"}
      pending={pending}
      defaultOpen
      bodyClassName="h-72"
      content={text}
      tavilyAnswer={tavilyAnswer}
    />
  );
};
