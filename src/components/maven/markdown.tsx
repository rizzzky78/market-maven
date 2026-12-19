"use client";

import { FC, memo, useRef } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { SquareArrowOutUpRight } from "lucide-react";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { cn } from "@/lib/utils";

/** Host name of a link, or the raw href when it is not an absolute URL. */
const linkLabel = (href: string) => {
  try {
    return new URL(href).hostname;
  } catch {
    return href;
  }
};

/**
 * Element styles of rendered markdown. Blocks carry no outer margin; the
 * container spaces them, so a reply split into blocks reads the same as one
 * rendered whole.
 */
const components: Components = {
  h1: ({ children }) => (
    <h1 className="scroll-m-20 text-lg font-semibold tracking-tight md:text-2xl">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="scroll-m-20 text-lg font-semibold tracking-tight">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="scroll-m-20 font-semibold">{children}</h3>
  ),
  h4: ({ children }) => (
    <h4 className="scroll-m-20 font-semibold">{children}</h4>
  ),
  p: ({ children }) => <p>{children}</p>,
  ul: ({ children }) => (
    <ul className="ml-5 list-disc space-y-1.5 marker:text-muted-foreground">
      {children}
    </ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="ml-5 list-decimal space-y-1.5 marker:text-muted-foreground"
    >
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold">{children}</strong>
  ),
  hr: () => <hr className="border-border" />,
  table: ({ children }) => (
    <div className="w-full overflow-x-auto rounded-lg border">
      <table className="w-full border-collapse text-sm tabular-nums">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-muted">{children}</thead>,
  tr: ({ children }) => (
    <tr className="border-b last:border-b-0">{children}</tr>
  ),
  th: ({ children }) => (
    <th className="px-3 py-2 text-left font-medium whitespace-nowrap">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="px-3 py-2 align-top">{children}</td>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-input pl-4 text-muted-foreground">
      {children}
    </blockquote>
  ),
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-lg bg-code-bg p-4 font-mono text-[13px] leading-relaxed [&_code]:bg-transparent [&_code]:p-0">
      {children}
    </pre>
  ),
  code: ({ children, className }) => (
    <code
      className={cn(
        "rounded-md bg-code-bg px-1.5 py-0.5 font-mono text-[0.875em]",
        className
      )}
    >
      {children}
    </code>
  ),
  a: ({ children, href }) => {
    if (!href) return <>{children}</>;
    return (
      <TooltipProvider>
        <Tooltip delayDuration={100}>
          <TooltipTrigger asChild>
            <a
              href={href}
              className="inline-flex items-center gap-1 rounded-sm text-brand underline underline-offset-2 decoration-brand/30 hover:decoration-brand focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              target="_blank"
              rel="noopener noreferrer"
            >
              {linkLabel(href)}
              <SquareArrowOutUpRight className="size-3" aria-hidden />
            </a>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[340px] rounded-xl">
            <p className="line-clamp-1">{href}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  },
};

/** Base type of rendered markdown: 15px prose, 16px from md, 1.65 leading. */
const proseClass =
  "max-w-[72ch] text-[15px] leading-[1.65] wrap-break-word md:text-base";

interface MarkdownProps {
  children: string;
  className?: string;
}

/** Renders one markdown string as a single block of prose. */
export const PureMarkdown: FC<MarkdownProps> = ({ children, className }) => (
  <div className={cn(proseClass, "space-y-3", className)}>
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw]}
      components={components}
    >
      {children}
    </ReactMarkdown>
  </div>
);

export const Markdown = memo(
  PureMarkdown,
  (prevProps, nextProps) =>
    prevProps.children === nextProps.children &&
    prevProps.className === nextProps.className
);

const FENCE = /^\s{0,3}(```|~~~)/;
const LIST_ITEM = /^\s*([-*+]|\d+[.)])\s/;

/**
 * Splits markdown into top-level blocks at blank lines outside code fences.
 * A list keeps its blank-line separated items and indented continuations, so
 * numbering and nesting survive. The last block is the one still streaming
 * and owns any fence that is not closed yet.
 */
export function splitMarkdownBlocks(text: string): string[] {
  const blocks: string[] = [];
  const lines = text.split("\n");
  let current: string[] = [];
  let inFence = false;

  const flush = () => {
    if (current.some((line) => line.trim())) blocks.push(current.join("\n"));
    current = [];
  };

  lines.forEach((line, index) => {
    if (FENCE.test(line)) inFence = !inFence;
    if (inFence || line.trim()) {
      current.push(line);
      return;
    }
    const next = lines.slice(index + 1).find((l) => l.trim());
    const inList = current.length > 0 && LIST_ITEM.test(current[0]);
    if (inList && next !== undefined && (LIST_ITEM.test(next) || /^\s/.test(next))) {
      current.push(line);
      return;
    }
    flush();
  });
  flush();
  return blocks;
}

/** One finished or streaming block. Memoized, so only changed text renders. */
const MarkdownBlock = memo<{ text: string }>(({ text }) => (
  <div data-md-block className="space-y-3">
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw]}
      components={components}
    >
      {text}
    </ReactMarkdown>
  </div>
));
MarkdownBlock.displayName = "MarkdownBlock";

interface StreamMarkdownProps extends MarkdownProps {
  /** Shows the caret after the last block while the reply is streaming. */
  streaming?: boolean;
}

/**
 * Markdown of an assistant reply, rendered per block: finished blocks keep
 * their text and skip rendering, so each streamed chunk only re-renders the
 * tail. In live messages each new block fades in once.
 */
export const StreamMarkdown: FC<StreamMarkdownProps> = ({
  children,
  className,
  streaming,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const blocks = splitMarkdownBlocks(children);

  useStaggerIn(ref, {
    selector: ":scope > [data-md-block]",
    count: blocks.length,
    channel: "markdown",
    from: { y: 4 },
  });

  return (
    <div
      ref={ref}
      className={cn(proseClass, "space-y-3", streaming && "maven-caret", className)}
    >
      {blocks.map((block, index) => (
        <MarkdownBlock key={index} text={block} />
      ))}
    </div>
  );
};
