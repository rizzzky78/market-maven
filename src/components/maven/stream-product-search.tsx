"use client";

import { FC, useEffect, useState } from "react";
import { DeepPartial } from "ai";
import { Product } from "@/lib/types/product";
import type { Streamed } from "@/lib/types/ai";
import { readStreamed } from "@/lib/utils";
import { ErrorMessage } from "@/components/maven/error-message";
import { ProductSearchView } from "@/components/maven/product-search";

interface StreamProps {
  query: string;
  products: Streamed<DeepPartial<Product[]>>;
  screenshot?: string;
  callId: string;
}

/** Product search while its results stream; tiles fill in as they arrive. */
export const StreamProductSearch: FC<StreamProps> = ({
  query,
  products,
  screenshot,
  callId,
}) => {
  const [raw, error, pending] = readStreamed(products);
  const [data, setData] = useState<DeepPartial<Product[]>>([]);

  useEffect(() => {
    if (raw) setData(raw);
  }, [raw]);

  if (error) {
    return (
      <ErrorMessage
        errorName="Products Container (Stream)"
        reason="Error stream-object-generation"
        raw={{ raw }}
      />
    );
  }

  return (
    <ProductSearchView
      query={query}
      screenshot={screenshot}
      callId={callId}
      products={Array.isArray(data) && data.length ? data : null}
      isFinished={!pending}
      shareDisabled={pending}
    />
  );
};
