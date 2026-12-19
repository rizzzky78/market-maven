"use client";

import { FC, useEffect, useState } from "react";
import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { DetailsGlobal, ProductDetails } from "@/lib/types/product";
import { ErrorMessage } from "@/components/maven/error-message";
import { DetailsInsightView } from "@/components/maven/product-details-insight";

type StreamProductDetailsProps = {
  content: Streamed<Record<string, unknown>>;
  callId: string;
  data: ProductDetails<DetailsGlobal>["object"];
};

/** Global product details while they stream; tiles fill in as they arrive. */
export const StreamProductDetailsInsight: FC<StreamProductDetailsProps> = ({
  callId,
  content,
  data,
}) => {
  const [raw, error, pending] = readStreamed(content);
  const [dataStream, setDataStream] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (raw) setDataStream(raw);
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
    <DetailsInsightView
      callId={callId}
      previousData={data.previousData}
      snapshots={data.snapshots}
      details={dataStream}
      externalData={data.externalData}
      pending={pending}
    />
  );
};
