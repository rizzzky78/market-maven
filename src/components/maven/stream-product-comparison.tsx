"use client";

import { useEffect, useState, type FC } from "react";
import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { ErrorMessage } from "@/components/maven/error-message";
import { ComparisonView } from "@/components/maven/product-comparison";

type StreamProductComparisonProps = {
  content: Streamed<Record<string, unknown>>;
  data: {
    compare: { title: string; callId: string }[];
    userIntent?: string | null;
  };
};

/** A comparison while it streams; attribute tiles appear as they arrive. */
export const StreamProductComparison: FC<StreamProductComparisonProps> = ({
  content,
  data,
}) => {
  const [raw, error] = readStreamed(content);
  const [dataStream, setDataStream] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (raw) setDataStream(raw);
  }, [raw]);

  if (error) {
    return (
      <ErrorMessage
        errorName="Stream Object Parsing Operation Failed"
        reason="There was an error while parsing the streamable-value input."
        raw={{ trace: { object: raw } }}
      />
    );
  }

  return (
    <ComparisonView
      compare={data.compare}
      userIntent={data.userIntent}
      callId=""
      comparison={dataStream}
      shareDisabled
    />
  );
};
