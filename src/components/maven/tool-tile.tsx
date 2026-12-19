import { ComponentProps, FC, ReactNode } from "react";
import { Info, Loader, LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Bento tile inside the conversation (DESIGN.md, "Bento tiles"): card
 * surface, hairline border, 12px radius, no shadow at rest.
 */
export const tileClass = "rounded-lg border bg-card p-4 text-card-foreground";

/** A tile nested in a tile: muted fill, no border, one level at most. */
export const innerTileClass = "rounded-md bg-muted p-3";

/** Touch-safe size of a compact icon button (24px pointer, 44px touch). */
export const iconButtonClass =
  "size-8 shrink-0 rounded-full pointer-coarse:size-11";

/** Primary action of a tool view: the one brand fill on the view. */
export const primaryActionClass =
  "rounded-full bg-brand text-brand-foreground shadow-none hover:bg-brand/90 pointer-coarse:h-11";

export const Tile: FC<ComponentProps<"section">> = ({
  className,
  ...props
}) => <section className={cn(tileClass, className)} {...props} />;

/** Label row of a tile: icon and 13px label, optional meta pushed right. */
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
 * view's actions on the right. The tiles of the view follow below it.
 */
export const ToolHeader: FC<{
  icon: LucideIcon;
  label: ReactNode;
  title?: ReactNode;
  actions?: ReactNode;
  id?: string;
}> = ({ icon: Icon, label, title, actions, id }) => (
  <header id={id} className="flex items-center gap-3">
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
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
 * Two readings of the same result: the attribute tiles, and a second view
 * (a table or the raw notes) that sits in one tile and scrolls inside it.
 */
export const BreakdownTabs: FC<{
  breakdown: ReactNode;
  altLabel: string;
  alt: ReactNode;
}> = ({ breakdown, altLabel, alt }) => (
  <Tabs defaultValue="breakdown" className="flex flex-col gap-3">
    <TabsList className="h-9 self-start rounded-full pointer-coarse:h-12">
      <TabsTrigger
        value="breakdown"
        className="h-7 rounded-full px-3 text-[13px] pointer-coarse:h-10"
      >
        Breakdown
      </TabsTrigger>
      <TabsTrigger
        value="alt"
        className="h-7 rounded-full px-3 text-[13px] pointer-coarse:h-10"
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
    <Skeleton className="size-8 shrink-0" />
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-4 w-48 max-w-full" />
    </div>
    {Array.from({ length: actions }, (_, index) => (
      <Skeleton key={index} className="size-9 shrink-0 rounded-full" />
    ))}
  </div>
);

/** Placeholder attribute tile: label row and a few fact rows. */
export const AttributeTileSkeleton: FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className={cn(tileClass, "flex flex-col gap-3")}>
    <Skeleton className="h-4 w-32" />
    {Array.from({ length: rows }, (_, index) => (
      <div key={index} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3.5 w-full" />
      </div>
    ))}
  </div>
);
