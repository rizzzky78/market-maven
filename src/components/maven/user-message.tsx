"use client";

import { FC, useRef } from "react";
import { ArrowLeftRight, Package, type LucideIcon } from "lucide-react";
import { useEnter } from "@/lib/motion/live-motion";
import { MessageTime, useLiveTime } from "./assistant-turn";
import { UserContentMessage } from "@/lib/types/ai";
import { Markdown } from "./markdown";
import { UserInquiryResponse } from "./user-inquiry-response";

/** Compact tonal card of a product sent along with the message. */
const AttachmentTile: FC<{ title: string; label: string; icon: LucideIcon }> = ({
  title,
  label,
  icon: Icon,
}) => (
  <li className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-muted/60 py-2 pr-3.5 pl-2">
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-muted-foreground">
      <Icon className="size-4" aria-hidden />
    </span>
    <span className="flex min-w-0 flex-col">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="line-clamp-1 text-[13px] font-medium text-foreground">
        {title}
      </span>
    </span>
  </li>
);

interface MessageProps {
  content: UserContentMessage;
}

/**
 * The user's message, right aligned: attached products, an inquiry answer,
 * the bubble, and the time it was sent below (live messages only; saved
 * messages carry no time). Rises in when live.
 */
export const UserMessage: FC<MessageProps> = ({ content }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);
  const time = useLiveTime();

  const attachments = [
    ...(content.attach_product
      ? [{ title: content.attach_product.product.title, label: "Product", icon: Package }]
      : []),
    ...(content.product_compare?.for.map((item) => ({
      title: item.title,
      label: "Compare",
      icon: ArrowLeftRight,
    })) ?? []),
  ];

  return (
    <div
      ref={ref}
      className="flex w-full flex-col items-end gap-2"
      data-testid="user-message"
    >
      {attachments.length > 0 && (
        <ul
          className={
            attachments.length > 1
              ? "grid w-full max-w-[80%] grid-cols-1 gap-2 sm:grid-cols-2"
              : "flex max-w-[80%]"
          }
          aria-label="Attached products"
        >
          {attachments.map((item, index) => (
            <AttachmentTile key={index} {...item} />
          ))}
        </ul>
      )}
      {content.inquiry_response && (
        <UserInquiryResponse inquiryResponse={content.inquiry_response} />
      )}
      {content.text_input && (
        <div className="w-fit max-w-[80%] rounded-[20px] bg-bubble-user px-4 py-2.5 text-foreground">
          <Markdown className="whitespace-pre-wrap">
            {content.text_input}
          </Markdown>
        </div>
      )}
      {time && (
        <p className="px-1 text-xs text-muted-foreground">
          <MessageTime time={time} />
        </p>
      )}
    </div>
  );
};
