"use client";

import { FC, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronUp, FlipHorizontal, NotepadText } from "lucide-react";
import { Lens } from "@/components/maven/lens";
import { ProductDetailsProps } from "@/lib/types/props";
import { ErrorMessage } from "@/components/maven/error-message";
import { Button } from "@/components/ui/button";
import { useMavenStateController } from "@/components/hooks/maven-state-controller";
import { ShareButton } from "@/components/maven/share-button";
import { ExtendedMessage } from "@/components/maven/extended-message";
import {
  AttributeGrid,
  FactList,
  splitAttributes,
} from "@/components/maven/dynamic-object-render";
import {
  iconButtonClass,
  PendingStatus,
  primaryActionClass,
  SourceLink,
  tileClass,
  ToolFootnote,
  ToolHeader,
} from "@/components/maven/tool-tile";
import { cn } from "@/lib/utils";

/** Keys that hold the headline price of an extracted product. */
const PRICE_KEY = /(^|_)price($|_)/i;

/**
 * Pulls the headline price and the title out of the plain facts, for the
 * hero tile; the remaining facts are listed under them.
 */
export const heroFacts = (data: Record<string, unknown> | undefined) => {
  const { facts } = splitAttributes(data);
  const price = facts.find(([key]) => PRICE_KEY.test(key));
  const title = facts.find(([key]) => key === "product_name" || key === "title");
  const rest = facts.filter((fact) => fact !== price && fact !== title);
  return {
    price: price ? String(price[1]) : undefined,
    title: title ? String(title[1]) : undefined,
    rest,
  };
};

/** Compare action of a product details view, shared by both sources. */
export const useAddToComparison = (callId: string, title: string) => {
  const { addToComparison, activeComparison, attachment } =
    useMavenStateController();
  const unavailable =
    Boolean(attachment) ||
    (activeComparison
      ? activeComparison.for.length === 2 ||
        activeComparison.for.some((item) => item.callId === callId)
      : false);
  return {
    unavailable,
    add: () => addToComparison({ for: { title, callId } }),
  };
};

interface ProductDetailsViewProps {
  query: string;
  link?: string;
  callId: string;
  screenshot?: string;
  details: Record<string, unknown> | undefined;
  externalData?: { markdown?: string | null; tavily?: string | null } | null;
  /** The details are still streaming: actions wait until they settle. */
  pending?: boolean;
  isSharedContent?: boolean;
}

/**
 * Tokopedia product details as tiles: a hero tile (page snapshot, title,
 * price and the plain facts, compare action) followed by one tile per
 * extracted group (specifications, pros and cons, verdict). Shared by the
 * streaming and the final view.
 */
export const ProductDetailsView: FC<ProductDetailsViewProps> = ({
  query,
  link,
  callId,
  screenshot,
  details,
  externalData,
  pending,
  isSharedContent,
}) => {
  const [open, setOpen] = useState(true);
  const [hovering, setHovering] = useState(false);
  const compare = useAddToComparison(callId, query);
  const { price, title, rest } = heroFacts(details);
  const locked = pending || isSharedContent;

  const hero = (
    <section
      className={cn(tileClass, "flex flex-col gap-4 sm:col-span-2 md:flex-row")}
    >
      {screenshot && (
        <div className="min-w-0 md:w-3/5">
          <Lens hovering={hovering} setHovering={setHovering} zoomFactor={2} lensSize={270}>
            <Image
              src={screenshot}
              alt={`Tokopedia product page for ${query}`}
              width={1400}
              height={788}
              quality={100}
              placeholder="blur"
              blurDataURL="/blured-placeholder.webp"
              className="h-auto w-full"
            />
          </Lens>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <h4 className="line-clamp-3 text-lg font-semibold tracking-tight md:text-2xl">
          {title ?? query}
        </h4>
        {price && (
          <p className="text-2xl font-semibold tabular-nums tracking-tight">
            {price}
          </p>
        )}
        {rest.length > 0 && <FactList facts={rest} />}
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Button
            className={cn(primaryActionClass, "h-9 px-4")}
            onClick={compare.add}
            disabled={locked || compare.unavailable}
          >
            <FlipHorizontal aria-hidden />
            Add to comparison
          </Button>
          {link && (
            <Button
              asChild
              variant="outline"
              className="h-9 rounded-full px-4 shadow-none pointer-coarse:h-11"
            >
              <a href={link} target="_blank" rel="noopener noreferrer">
                Open on Tokopedia
                <ArrowUpRight aria-hidden />
              </a>
            </Button>
          )}
        </div>
      </div>
    </section>
  );

  return (
    <div className="flex w-full flex-col gap-6">
      {externalData?.tavily && externalData?.markdown && (
        <ExtendedMessage
          content={externalData.markdown}
          tavilyAnswer={externalData.tavily}
        />
      )}
      <section className="flex w-full flex-col gap-3" aria-label="Product details">
        <ToolHeader
          icon={NotepadText}
          label={
            <>
              Product details from{" "}
              <SourceLink href="https://www.tokopedia.com/">Tokopedia</SourceLink>
            </>
          }
          title={query}
          actions={
            <>
              {pending && <PendingStatus />}
              <ShareButton
                title="Product Details"
                subtitle={query}
                type="product-details"
                callId={callId}
                disabled={locked}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen((prev) => !prev)}
                className={iconButtonClass}
                aria-label={open ? "Collapse details" : "Expand details"}
                aria-expanded={open}
              >
                <ChevronUp
                  className={cn(
                    "transition-transform duration-200 motion-reduce:transition-none",
                    !open && "rotate-180"
                  )}
                  aria-hidden
                />
              </Button>
            </>
          }
        />
        <AttributeGrid
          data={open ? details : undefined}
          channel="details"
          lead={hero}
          hideFacts
        />
        <ToolFootnote>
          AI generated from the product page, for reference only. Maven is not
          affiliated with the marketplace.
        </ToolFootnote>
      </section>
    </div>
  );
};

export const ProductDetails: FC<ProductDetailsProps> = ({
  content,
  isSharedContent,
}) => {
  const { success, args, data } = content;

  if (!success) {
    return (
      <ErrorMessage
        errorName="Invalid Data Tool Results"
        reason="Data tool results failed to render. This occur when received data tool are invalid on pre-processing the results."
        raw={{ args, data }}
      />
    );
  }

  const {
    callId,
    object: { productDetails, screenshot, externalData },
  } = data;

  return (
    <ProductDetailsView
      query={args.query}
      link={args.link}
      callId={callId}
      screenshot={screenshot}
      details={productDetails}
      externalData={externalData}
      isSharedContent={isSharedContent}
    />
  );
};
