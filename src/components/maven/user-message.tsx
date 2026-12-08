"use client";

import { FC, useRef } from "react";
import { useEnter } from "@/lib/motion/live-motion";
import { Markdown } from "./markdown";
import { ArrowUpRight } from "lucide-react";
import { UserContentMessage } from "@/lib/types/ai";
import { Badge } from "../ui/badge";
import { UserInquiryResponse } from "./user-inquiry-response";

interface MessageProps {
  content: UserContentMessage;
}

/** The user's message: attachments and a right-aligned bubble. Rises in when live. */
export const UserMessage: FC<MessageProps> = ({ content }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEnter(ref);

  return (
    <div
      ref={ref}
      className="flex w-full flex-col items-end gap-2"
      data-testid="user-message"
    >
      {content.attach_product && (
        <Badge
          variant={"outline"}
          className="flex max-w-[80%] items-center gap-1.5 rounded-full px-3 py-1.5 font-normal"
        >
          <ArrowUpRight className="size-3.5 shrink-0 text-brand" />
          <span className="line-clamp-1 text-xs">
            {content.attach_product.product.title}
          </span>
        </Badge>
      )}
      {content.product_compare && (
        <div className="grid max-w-[80%] grid-cols-1 gap-1.5 sm:grid-cols-2">
          {content.product_compare.for.map((compare, index) => (
            <Badge
              key={index}
              variant={"outline"}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-normal"
            >
              <ArrowUpRight className="size-3.5 shrink-0 text-brand" />
              <span className="line-clamp-1 text-xs">{compare.title}</span>
            </Badge>
          ))}
        </div>
      )}
      {content.inquiry_response && (
        <UserInquiryResponse inquiryResponse={content.inquiry_response} />
      )}
      {content.text_input && (
        <div className="w-fit max-w-[80%] rounded-3xl bg-bubble-user px-4 py-2.5 text-foreground">
          <Markdown className="whitespace-pre-wrap">
            {content.text_input}
          </Markdown>
        </div>
      )}
    </div>
  );
};
