import type { FC, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Section anchors in page order, listed by the section nav. */
export const AI_SETTINGS_SECTIONS = [
  { id: "connections", label: "Connections" },
  { id: "models", label: "Models" },
  { id: "behavior", label: "Behavior" },
  { id: "analysis", label: "Analysis" },
  { id: "usage", label: "Usage" },
  { id: "account", label: "Account" },
] as const;

/** Section nav pills, shared with the skeleton. */
export const SECTION_NAV_CLASS =
  "sticky top-12 z-10 -mx-4 flex gap-1 overflow-x-auto bg-background [scrollbar-width:none] px-4 py-2 md:top-14 md:-mx-8 md:px-8 xl:-mx-12 xl:px-12";

/** Page tile surface of a settings section, shared with the skeleton. */
export const SETTINGS_TILE_CLASS = "@container w-full rounded-xl border bg-card p-4 md:p-5";

/** Width of a tile: the 42rem form column, or the 64rem data width. */
export const settingsTileWidth = (wide?: boolean) => (wide ? "max-w-5xl" : "max-w-2xl");

type SettingsTileProps = {
  /** Anchor of the section, also the base of its heading id. */
  id: string;
  title: string;
  description?: ReactNode;
  /** Control aligned with the heading, such as an add button or a range switch. */
  action?: ReactNode;
  /** Data sections (tables, charts) use the wider column. */
  wide?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * One AI settings section as a bento page tile: heading row with an optional
 * action, then the section content. The anchor clears the sticky header and
 * section nav when jumped to.
 */
export const SettingsTile: FC<SettingsTileProps> = ({
  id,
  title,
  description,
  action,
  wide,
  className,
  children,
}) => (
  <section
    id={id}
    aria-labelledby={`${id}-heading`}
    className={cn(SETTINGS_TILE_CLASS, settingsTileWidth(wide), "flex scroll-mt-28 flex-col gap-6 md:scroll-mt-32", className)}
  >
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="min-w-0 max-w-prose flex-1 basis-64">
        <h2 id={`${id}-heading`} className="text-lg font-semibold tracking-tight">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>
);
