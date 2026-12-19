import { FC } from "react";
import { MessageSquareReply } from "lucide-react";
import { InquiryResponse } from "@/lib/types/ai";

interface InquiryProps {
  inquiryResponse: InquiryResponse;
}

/**
 * The user's answer to an inquiry, as a right-aligned tonal card above the bubble:
 * the question, the picked options as chips and any typed text.
 */
export const UserInquiryResponse: FC<InquiryProps> = ({ inquiryResponse }) => {
  const { question, selected, input, skipped } = inquiryResponse;

  return (
    <section
      className="flex w-full max-w-[80%] flex-col gap-3 rounded-2xl bg-muted/60 p-4 sm:w-auto sm:min-w-72"
      aria-label="Inquiry response"
    >
      <p className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
        <MessageSquareReply className="size-4 shrink-0" aria-hidden />
        {skipped ? "Inquiry skipped" : "Inquiry response"}
      </p>
      {question && (
        <p className="text-sm text-pretty text-foreground">{question}</p>
      )}
      {!skipped && selected && selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected options">
          {selected.map((option, index) => (
            <li
              key={index}
              className="rounded-full bg-background px-2.5 py-1 text-xs font-medium capitalize"
            >
              {option.replaceAll("_", " ")}
            </li>
          ))}
        </ul>
      )}
      {!skipped && input && (
        <p className="rounded-xl bg-background px-3 py-2 text-sm text-pretty">
          {input}
        </p>
      )}
    </section>
  );
};
