"use client";

import Link from "next/link";
import Image from "next/image";
import { Product } from "@/lib/types/product";
import { DeepPartial } from "ai";
import { readStreamed } from "@/lib/utils";
import type { Streamed } from "@/lib/types/ai";
import { Search, Info, SearchCheck, ChevronUp } from "lucide-react";
import { FC, useState, useEffect, useRef } from "react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/maven/error-message";
import { Lens } from "@/components/maven/lens";
import { ProductCard } from "@/components/maven/product-card";
import { ShareButton } from "@/components/maven/share-button";
import { Separator } from "@/components/ui/separator";

interface StreamProps {
  query: string;
  products: Streamed<DeepPartial<Product[]>>;
  screenshot?: string;
  callId: string;
}

export const StreamProductSearch: FC<StreamProps> = ({
  query,
  products,
  screenshot,
  callId,
}) => {
  const [raw, error, pending] = readStreamed(products);
  const [data, setData] = useState<DeepPartial<Product[]>>([]);
  const [hovering, setHovering] = useState(false);
  const [open, setOpen] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (raw) setData(raw);
  }, [raw]);

  useStaggerIn(gridRef, {
    selector: ":scope > [data-product]",
    count: open && Array.isArray(data) ? data.length : 0,
    channel: "products",
  });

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
    <div className="w-full mb-5">
      <div className="absolute ml-4 -mt-4">
        <div className="rounded-full border bg-background text-muted-foreground py-1 pl-2 pr-3 flex items-center">
          <Search className="size-4 mr-1" />
          <p className="text-xs font-semibold">
            Search Product by
            <Link
              href={"https://www.tokopedia.com/"}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-1 font-medium text-foreground underline-offset-2 hover:underline"
            >
              Tokopedia
            </Link>
          </p>
        </div>
      </div>
      <div className="w-full border rounded-2xl px-4 py-2">
        {screenshot && (
          <div className="my-1 pt-1">
            <div>
              <Lens
                hovering={hovering}
                setHovering={setHovering}
                zoomFactor={2}
                lensSize={270}
              >
                <Image
                  src={screenshot}
                  alt={query}
                  width={1400}
                  height={788}
                  quality={100}
                  placeholder={"blur"}
                  blurDataURL="/blured-placeholder.webp"
                />
              </Lens>
              <div className="w-fit p-1 mt-1 flex items-center justify-between">
                <div className="flex items-start">
                  <Info className="size-4 shrink-0 mr-1 text-muted-foreground" />
                  <p className="text-xs">
                    Maven is not affiliated with the relevant online
                    marketplace, the displayed results may not match the
                    user&apos;s intent.
                  </p>
                </div>
                <ShareButton
                  title={"Product Search"}
                  type={"product-search"}
                  callId={callId}
                />
              </div>
            </div>
          </div>
        )}
        <Separator className="mb-4" />
        <div className="mt-2 items-center bg-secondary text-secondary-foreground mb-2 py-1 pl-3 pr-1 rounded-xl">
          <div className="flex justify-between">
            <div className="flex items-center space-x-2">
              <SearchCheck className="size-4 shrink-0" />
              <h3 className="text-sm line-clamp-1">
                Product Search:
                <span className="ml-1 font-semibold">{query}</span>
              </h3>
            </div>
            <div>
              <Button
                variant={"ghost"}
                size={"icon"}
                onClick={() => setOpen((prev) => !prev)}
                className="rounded-full"
                aria-label={open ? "Collapse results" : "Expand results"}
                aria-expanded={open}
              >
                <ChevronUp className={`size-3 shrink-0 transition-all ${
                    open ? "" : "rotate-180"
                  }`}
                />
              </Button>
            </div>
          </div>
        </div>
        {open && (
            <div className="mt-4 mb-2">
              <div
                ref={gridRef}
                className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-2"
              >
                {Array.isArray(data)
                  ? data.map((product, index) => (
                      <div key={`product-${index}`} data-product>
                        <ProductCard
                          product={product as Partial<Product>}
                          isFinished={!pending}
                        />
                      </div>
                    ))
                  : null}
              </div>
            </div>
          )}
      </div>
    </div>
  );
};
