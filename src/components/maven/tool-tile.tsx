import { ComponentProps, FC, ReactNode } from "react";
import { ChevronRight, Info, Loader, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Result card of a tool view (DESIGN.md, "Chat panel language"): a tonal
 * fill instead of a hairline, 16px radius, no shadow.
 */
export const tileClass = "rounded-2xl bg-muted/60 p-4 text-foreground";

/**
 * A surface inside a result card: one fill step back towards the page, so
 * it reads as an inset well. Surfaces nest one level at most.
 */
export const innerTileClass = "rounded-xl bg-background p-3";

/**
 * Placeholder card: the card fill, with its skeleton bars one step darker so
 * they still read on the tonal fill.
 */
export const skeletonTileClass = cn(
  tileClass,
  "[&_.animate-pulse]:bg-foreground/10"
);

/** Inline mono token (a source, a scope, a model): `rounded-md` muted chip. */
export const tokenClass =
  "inline-flex max-w-full items-center truncate rounded-md bg-muted px-1.5 py-px font-mono text-xs text-foreground";

/** Touch-safe size of a compact icon button (32px pointer, 44px touch). */
export const iconButtonClass =
  "size-8 shrink-0 rounded-full hover:bg-foreground/5 pointer-coarse:size-11";

const pillClass =
  "h-9 rounded-full px-4 text-[13px] font-medium shadow-none pointer-coarse:h-11";

/** The single primary action of a view: the one brand fill on it. */
export const primaryActionClass = cn(
  pillClass,
  "bg-brand text-brand-foreground hover:bg-brand/90"
);

/** High-emphasis action that is not the view's primary one: neutral pill. */
export const neutralActionClass = cn(
  pillClass,
  "bg-primary text-primary-foreground hover:bg-primary/90"
);

/** Secondary action: a quiet tonal pill. */
export const secondaryActionClass = cn(
  pillClass,
  "bg-foreground/10 text-foreground hover:bg-foreground/15"
);

/** Low-emphasis action: transparent until hovered. */
export const ghostActionClass = cn(
  pillClass,
  "bg-transparent px-3 text-foreground hover:bg-foreground/5"
);

export const Tile: FC<ComponentProps<"section">> = ({
  className,
  ...props
}) => <section className={cn(tileClass, className)} {...props} />;

/** Label row of a card: icon and 13px label, optional meta pushed right. */
export const TileLabel: FC<{
  icon?: LucideIcon;
  children: ReactNode;
  meta?: ReactNode;
  className?: string;
}> = ({ icon: Icon, children, meta, className }) => (
  <div className={cn("flex min-h-6 items-center gap-2", className)}>
    {Icon && (
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    )}
    <h4 className="min-w-0 flex-1 truncate text-[13px] font-medium">
      {children}
    </h4>
    {meta && (
      <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
        {meta}
      </div>
    )}
  </div>
);

/**
 * Unboxed header of a tool view: what ran (label), on what (title) and the
 * view's actions on the right. The cards of the view follow below it.
 */
export const ToolHeader: FC<{
  icon: LucideIcon;
  label: ReactNode;
  title?: ReactNode;
  actions?: ReactNode;
  id?: string;
}> = ({ icon: Icon, label, title, actions, id }) => (
  <header id={id} className="flex items-center gap-3">
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted/60">
      <Icon className="size-4" aria-hidden />
    </span>
    <div className="min-w-0 flex-1">
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      {title && (
        <h3 className="truncate text-[15px] font-medium leading-snug">
          {title}
        </h3>
      )}
    </div>
    {actions && <div className="flex shrink-0 items-center">{actions}</div>}
  </header>
);

/** Status of a view whose data is still streaming: icon and text. */
export const PendingStatus: FC<{ label?: string }> = ({
  label = "Generating",
}) => (
  <span
    role="status"
    className="mr-1 flex items-center gap-1 text-xs text-muted-foreground"
  >
    <Loader className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
    {label}
  </span>
);

/** 12px caption under a tool view (disclaimers, provenance). */
export const ToolFootnote: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <p
    className={cn(
      "flex items-start gap-1.5 text-xs text-muted-foreground",
      className
    )}
  >
    <Info className="mt-px size-3.5 shrink-0" aria-hidden />
    <span>{children}</span>
  </p>
);

/**
 * Navigable result card: the whole card is the link or button. Callers put
 * `resultCardClass` on their `<a>` or `<button>` and `ResultCardContent`
 * inside it.
 */
export const resultCardClass =
  "group flex min-h-11 w-full min-w-0 items-center gap-3 rounded-2xl bg-muted/60 p-3 text-left text-foreground transition-colors duration-100 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60";

/** Leading media of a result card: an icon in a round inset chip. */
export const ResultCardIcon: FC<{ icon: LucideIcon }> = ({ icon: Icon }) => (
  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background">
    <Icon className="size-4 text-muted-foreground" aria-hidden />
  </span>
);

/** Media, title, subtitle and the trailing chevron of a result card. */
export const ResultCardContent: FC<{
  media?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Trailing icon; a chevron by default. */
  trailing?: LucideIcon;
}> = ({ media, title, subtitle, trailing: Trailing = ChevronRight }) => (
  <>
    {media}
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="truncate text-sm font-medium">{title}</span>
      {subtitle && (
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-muted-foreground tabular-nums">
          {subtitle}
        </span>
      )}
    </span>
    <Trailing
      className="size-4 shrink-0 text-muted-foreground transition-transform duration-100 group-hover:translate-x-0.5 motion-reduce:transition-none"
      aria-hidden
    />
  </>
);

/**
 * Two readings of the same result: the attribute cards, and a second view
 * (a table or the raw notes) that sits in one card and scrolls inside it.
 * The switch is a segmented control on a tonal track.
 */
export const BreakdownTabs: FC<{
  breakdown: ReactNode;
  altLabel: string;
  alt: ReactNode;
}> = ({ breakdown, altLabel, alt }) => (
  <Tabs defaultValue="breakdown" className="flex flex-col gap-3">
    <TabsList className="h-9 self-start rounded-full bg-muted/60 p-1 pointer-coarse:h-12">
      <TabsTrigger
        value="breakdown"
        className="h-7 rounded-full px-3 text-[13px] data-[state=active]:bg-background data-[state=active]:shadow-sm pointer-coarse:h-10"
      >
        Breakdown
      </TabsTrigger>
      <TabsTrigger
        value="alt"
        className="h-7 rounded-full px-3 text-[13px] data-[state=active]:bg-background data-[state=active]:shadow-sm pointer-coarse:h-10"
      >
        {altLabel}
      </TabsTrigger>
    </TabsList>
    <TabsContent value="breakdown" className="mt-0">
      {breakdown}
    </TabsContent>
    <TabsContent value="alt" className="mt-0">
      <Tile className="max-h-[32rem] overflow-y-auto">{alt}</Tile>
    </TabsContent>
  </Tabs>
);

/** Text link to a data source in a tool view label. */
export const SourceLink: FC<{ href: string; children: ReactNode }> = ({
  href,
  children,
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="rounded-sm font-medium text-foreground underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
  >
    {children}
  </a>
);

/** Placeholder header row of a tool view: icon chip, label, title, actions. */
export const ToolHeaderSkeleton: FC<{ actions?: number }> = ({ actions = 1 }) => (
  <div className="flex items-center gap-3">
    <Skeleton className="size-8 shrink-0 rounded-full" />
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-4 w-48 max-w-full" />
    </div>
    {Array.from({ length: actions }, (_, index) => (
      <Skeleton key={index} className="size-8 shrink-0 rounded-full" />
    ))}
  </div>
);

/** Placeholder attribute card: label row and a few fact rows. */
export const AttributeTileSkeleton: FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className={cn(skeletonTileClass, "flex flex-col gap-3")}>
    <Skeleton className="h-4 w-32" />
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3.5 w-full" />
      </div>
    ))}
  </div>
);
