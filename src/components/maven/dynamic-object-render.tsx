"use client";

/* eslint-disable @next/next/no-img-element */
import { FC, memo, useRef } from "react";
import {
  Award,
  Cpu,
  List,
  LucideIcon,
  Star,
  Tag,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useStaggerIn } from "@/lib/motion/live-motion";
import { cn } from "@/lib/utils";
import { innerTileClass, TileLabel, tileClass } from "@/components/maven/tool-tile";

type Entry = [string, unknown];

type Primitive = string | number | boolean;

const isPrimitive = (value: unknown): value is Primitive =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean";

const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  (typeof value === "string" && !value.trim()) ||
  (Array.isArray(value) && value.length === 0) ||
  (typeof value === "object" && !Array.isArray(value) && !Object.keys(value as object).length);

/** `key_specifications` becomes "Key specifications". */
export const humanizeKey = (key: string) => {
  const words = key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
  if (!words.length) return key;
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const numberFormat = new Intl.NumberFormat("en");

/**
 * Extracted specs carry dates such as release dates as ISO strings. They
 * read as a calendar day, formatted in UTC so server and client agree and
 * a midnight-UTC date never shifts to the previous day.
 */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

/** Yes or No for flags, digit grouping for large numbers, readable ISO dates. */
const formatPrimitive = (value: Primitive) => {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number" && Math.abs(value) >= 10_000) {
    return numberFormat.format(value);
  }
  if (typeof value === "string" && ISO_DATE.test(value.trim())) {
    const date = new Date(value.trim());
    if (!Number.isNaN(date.getTime())) return dateFormat.format(date);
  }
  return String(value);
};

const isUrl = (value: string) => /^https?:\/\//i.test(value.trim());

const isImageUrl = (value: string) =>
  isUrl(value) && /\.(avif|gif|jpe?g|png|webp)(\?|$)/i.test(value);

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Icons for well-known groups; any other group shows its label alone. */
const GROUP_ICONS: [string[], LucideIcon][] = [
  [["pros", "advantages", "strengths", "benefits"], ThumbsUp],
  [["cons", "disadvantages", "weaknesses", "drawbacks", "limitations"], ThumbsDown],
  [["verdict", "recommendation", "recommendations", "winner", "conclusion"], Award],
  [["specifications", "specs", "spec", "performance", "hardware"], Cpu],
  [["price", "pricing", "cost"], Tag],
  [["rating", "ratings", "review", "reviews"], Star],
];

const groupIcon = (key: string): LucideIcon | undefined => {
  const words = humanizeKey(key).toLowerCase().split(" ");
  return GROUP_ICONS.find(([names]) => names.some((n) => words.includes(n)))?.[1];
};

/** Prose (a verdict, a long note) reads better as its own tile than as a fact row. */
const isProse = (key: string, value: Primitive) =>
  typeof value === "string" &&
  !isUrl(value) &&
  (value.length > 100 || groupIcon(key) === Award);

/** Splits an object into its plain facts and its nested groups. */
export const splitAttributes = (data: Record<string, unknown> | undefined) => {
  const facts: [string, Primitive][] = [];
  const groups: Entry[] = [];
  for (const [key, value] of Object.entries(data ?? {})) {
    if (isEmpty(value)) continue;
    if (isPrimitive(value) && !isProse(key, value)) facts.push([key, value]);
    else groups.push([key, value]);
  }
  return { facts, groups };
};

const PrimitiveValue: FC<{ value: Primitive }> = ({ value }) => {
  const text = formatPrimitive(value);
  if (typeof value === "string" && isUrl(value)) {
    return (
      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-sm text-brand underline-offset-2 break-all hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {hostOf(value)}
      </a>
    );
  }
  return <>{text}</>;
};

/** Label and value rows of plain facts, separated by space instead of rules. */
export const FactList: FC<{ facts: [string, Primitive][]; className?: string }> = ({
  facts,
  className,
}) => (
  <dl className={cn("flex flex-col gap-2 text-sm", className)}>
    {facts.map(([key, value]) => (
      <div
        key={key}
        className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3"
      >
        <dt className="text-[13px] text-muted-foreground">{humanizeKey(key)}</dt>
        <dd className="tabular-nums break-words">
          <PrimitiveValue value={value} />
        </dd>
      </div>
    ))}
  </dl>
);

const PrimitiveList: FC<{ items: Primitive[] }> = ({ items }) => {
  const strings = items.map(formatPrimitive);
  if (strings.every(isImageUrl)) {
    return (
      <div className="flex flex-wrap gap-2">
        {strings.map((url, index) => (
          <a
            key={url}
            href={url}
            aria-label={`Open image ${index + 1} of ${strings.length}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block size-20 overflow-hidden rounded-lg bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {/** Product photos ship on white, so the well stays white in every theme. */}
            <img src={url} alt="" className="size-full object-contain" />
          </a>
        ))}
      </div>
    );
  }
  if (strings.every((text) => text.length <= 40)) {
    return (
      <ul className="flex flex-wrap gap-1.5">
        {strings.map((text, index) => (
          <li
            key={`${text}-${index}`}
            className="rounded-full bg-foreground/5 px-2.5 py-0.5 text-xs"
          >
            {text}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="list-disc space-y-1 pl-4 text-sm marker:text-muted-foreground">
      {strings.map((text, index) => (
        <li key={`${index}`}>
          <PrimitiveValue value={text} />
        </li>
      ))}
    </ul>
  );
};

/** Name of an object in a list, used as the heading of its group. */
const itemTitle = (item: Record<string, unknown>) => {
  const key = ["name", "title", "product_name", "product", "label", "use_case", "factor"].find(
    (k) => typeof item[k] === "string" && item[k]
  );
  return key ? { title: String(item[key]), rest: { ...item, [key]: undefined } } : { rest: item };
};

/**
 * A nested value inside a tile. The first level of nesting gets a muted
 * inner tile; deeper levels are separated by headings only, so tiles never
 * nest more than one level.
 */
const NestedValue: FC<{ value: unknown; depth: number }> = ({ value, depth }) => {
  if (isPrimitive(value)) {
    return (
      <p className="text-sm break-words">
        <PrimitiveValue value={value} />
      </p>
    );
  }
  if (Array.isArray(value)) {
    const items = value.filter((item) => !isEmpty(item));
    if (items.every(isPrimitive)) return <PrimitiveList items={items} />;
    return (
      <div className={cn("flex flex-col", depth === 0 ? "gap-2" : "gap-3")}>
        {items.map((item, index) =>
          isPrimitive(item) || Array.isArray(item) ? (
            <NestedValue key={index} value={item} depth={depth + 1} />
          ) : (
            <Group
              key={index}
              {...itemTitle(item as Record<string, unknown>)}
              depth={depth}
            />
          )
        )}
      </div>
    );
  }
  return <ObjectRows data={value as Record<string, unknown>} depth={depth} />;
};

const Group: FC<{
  title?: string;
  rest: Record<string, unknown>;
  depth: number;
}> = ({ title, rest, depth }) => (
  <div className={cn(depth === 0 ? innerTileClass : "pl-3")}>
    {title && <p className="mb-1.5 text-[13px] font-medium">{title}</p>}
    <ObjectRows data={rest} depth={depth + 1} />
  </div>
);

const ObjectRows: FC<{ data: Record<string, unknown>; depth: number }> = ({
  data,
  depth,
}) => {
  const { facts, groups } = splitAttributes(data);
  return (
    <div className="flex flex-col gap-3">
      {facts.length > 0 && <FactList facts={facts} />}
      {groups.map(([key, value]) => {
        const content = <NestedValue value={value} depth={depth + 1} />;
        return depth === 0 ? (
          <div key={key} className={innerTileClass}>
            <p className="mb-1.5 text-[13px] font-medium">{humanizeKey(key)}</p>
            {content}
          </div>
        ) : (
          <div key={key}>
            <p className="mb-1 text-xs font-medium text-muted-foreground">
              {humanizeKey(key)}
            </p>
            {content}
          </div>
        );
      })}
    </div>
  );
};

/** A card in the column pack: never split across columns, 12px apart. */
const tilePackClass = "mb-3 break-inside-avoid last:mb-0";

interface AttributeGridProps {
  /** Dynamic object from an extractor: plain facts and nested groups. */
  data: Record<string, unknown> | undefined;
  /** Stagger channel shared by the streaming and final view of the same data. */
  channel: string;
  /** Leaves the plain facts out, when a hero tile above already shows them. */
  hideFacts?: boolean;
  /** Label of the facts tile. */
  factsLabel?: string;
}

/**
 * Renders a dynamic object as result cards: one card for its plain facts and
 * one per nested group. Group sizes vary a lot (a spec sheet next to three
 * pros), so the cards pack into balanced columns instead of stretched grid
 * rows. In a live reply each new card staggers in once.
 */
const PureAttributeGrid: FC<AttributeGridProps> = ({
  data,
  channel,
  hideFacts,
  factsLabel = "Overview",
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { facts, groups } = splitAttributes(data);
  const showFacts = !hideFacts && facts.length > 0;
  const count = groups.length + (showFacts ? 1 : 0);

  useStaggerIn(ref, { selector: ":scope > [data-tile]", count, channel });

  if (!count) return null;

  return (
    <div ref={ref} className="gap-3 sm:columns-2">
      {showFacts && (
        <section data-tile className={cn(tileClass, tilePackClass, "flex flex-col gap-3")}>
          <TileLabel icon={List}>{factsLabel}</TileLabel>
          <FactList facts={facts} />
        </section>
      )}
      {groups.map(([key, value]) => (
        <section
          key={key}
          data-tile
          className={cn(tileClass, tilePackClass, "flex min-w-0 flex-col gap-3")}
        >
          <TileLabel icon={groupIcon(key)}>{humanizeKey(key)}</TileLabel>
          <NestedValue value={value} depth={0} />
        </section>
      ))}
    </div>
  );
};

/** Memoized on the data object, so streamed updates of other views skip it. */
export const AttributeGrid = memo(
  PureAttributeGrid,
  (prev, next) =>
    prev.data === next.data && prev.hideFacts === next.hideFacts
);
