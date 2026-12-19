"use client";

import { FC, useEffect, useState } from "react";
import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { ErrorMessage } from "@/components/maven/error-message";
import { ProductDetailsView } from "@/components/maven/product-details";

interface StreamProductDetailsProps {
  content: Streamed<Record<string, unknown>>;
  callId: string;
  query: string;
  link: string;
  screenshot?: string;
  externalData?: { markdown: string; tavily: string };
}

/** Tokopedia product details while they stream; tiles fill in as they arrive. */
export const StreamProductDetails: FC<StreamProductDetailsProps> = ({
  content,
  callId,
  query,
  link,
  screenshot,
  externalData,
}) => {
  const [raw, error, pending] = readStreamed(content);
  const [data, setData] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (raw) setData(raw);
  }, [raw]);

  if (error) {
    return (
      <ErrorMessage
        errorName="Stream Object Parsing Operation Failed"
        reason="There was an error while parsing the streamable-value input."
        raw={{ trace: raw }}
      />
    );
  }

  return (
    <ProductDetailsView
      query={query}
      link={link}
      callId={callId}
      screenshot={screenshot}
      details={data}
      externalData={externalData}
      pending={pending}
    />
  );
};
