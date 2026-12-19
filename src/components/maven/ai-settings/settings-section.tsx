import type { FC, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Section anchors in page order, listed by the section nav. */
export const AI_SETTINGS_SECTIONS = [
  { id: "connections", label: "Connections" },
  { id: "models", label: "Models" },
  { id: "behavior", label: "Chat behavior" },
  { id: "analysis", label: "Analysis" },
  { id: "appearance", label: "Appearance" },
  { id: "usage", label: "Usage" },
  { id: "account", label: "Account" },
] as const;

export type AiSettingsSectionId = (typeof AI_SETTINGS_SECTIONS)[number]["id"];

/**
 * Page grid: the section nav as a sticky row above the content, and as a
 * sticky left column once the page is 56rem wide. It queries the page
 * (`@container/settings` on the route wrapper), not the viewport, so an
 * expanded sidebar at `lg` keeps the row layout. Shared with the skeleton.
 */
export const SETTINGS_LAYOUT_CLASS =
  "flex w-full flex-col @4xl/settings:grid @4xl/settings:grid-cols-[12rem_minmax(0,1fr)] @4xl/settings:items-start @4xl/settings:gap-10 @6xl/settings:grid-cols-[14rem_minmax(0,1fr)] @6xl/settings:gap-14";

/**
 * Section nav: an edge-to-edge scrolling row under the header on narrow
 * pages, a vertical list pinned under the header on wide ones.
 */
export const SECTION_NAV_CLASS =
  "sticky top-12 z-10 -mx-4 flex gap-1 overflow-x-auto bg-background px-4 py-2 [scrollbar-width:none] md:top-14 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8 @4xl/settings:top-20 @4xl/settings:mx-0 @4xl/settings:flex-col @4xl/settings:overflow-visible @4xl/settings:p-0";

/** One section nav entry; the active one gets `aria-current`. */
export const SECTION_NAV_ITEM_CLASS =
  "inline-flex h-9 shrink-0 items-center rounded-lg px-3 text-sm whitespace-nowrap text-muted-foreground transition-colors duration-100 hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=true]:bg-foreground/10 aria-[current=true]:font-semibold aria-[current=true]:text-foreground pointer-coarse:h-11";

/**
 * Content column: sections stacked with room between them. Form sections
 * keep a 64rem measure; data sections (`wide`) use the full width.
 */
export const SETTINGS_CONTENT_CLASS = "flex min-w-0 flex-col gap-10 pt-4 @4xl/settings:pt-0";

/**
 * Tonal card that holds a section's rows (DESIGN.md, "Chat panel language":
 * fill, not line). Rows are split by a hairline of page color, so they read
 * as stacked tiles of one card. Text fields and select triggers on it take
 * the page fill, a 2px focus ring and the touch height.
 */
export const SETTINGS_CARD_CLASS = cn(
  "@container flex flex-col divide-y divide-background overflow-hidden rounded-2xl bg-muted/60",
  "[&_:is(input:not([type=checkbox]),textarea,button[role=combobox])]:bg-background",
  "[&_:is(input,textarea,button[role=combobox]):focus-visible]:ring-2",
  "pointer-coarse:[&_:is(input:not([type=checkbox]),button[role=combobox])]:h-11"
);

/** Two-column form row: label and help left, control right on wide cards. */
export const SETTINGS_ROW_CLASS =
  "grid gap-3 p-4 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl:gap-8 @2xl:p-5";

/** Dialogs of the settings page: a raised surface, no hairline. */
export const SETTINGS_DIALOG_CLASS =
  "border-0 bg-surface-raised font-(family-name:--font-satoshi) shadow-sm sm:rounded-2xl";

/** Square checkbox with the 2px focus ring; the theme radius would round it. */
export const CHECKBOX_CLASS =
  "rounded-[4px] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Irreversible action: a destructive filled pill, sized like the tool-tile pills. */
export const destructiveActionClass =
  "h-9 rounded-full bg-destructive px-4 text-[13px] font-medium text-destructive-foreground shadow-none hover:bg-destructive/90 pointer-coarse:h-11";

type SettingsSectionProps = {
  /** Anchor of the section, also the base of its heading id. */
  id: AiSettingsSectionId;
  title: string;
  description?: ReactNode;
  /** Control aligned with the heading, such as an add button or a range switch. */
  action?: ReactNode;
  /** Data sections (charts, tables) span the full content width. */
  wide?: boolean;
  /** Rows of the section; rendered inside the tonal card. */
  children: ReactNode;
  className?: string;
};

/**
 * One AI settings section: an unboxed heading row with an optional action,
 * then the section's rows on a tonal card. The anchor clears the sticky
 * header (and the section nav row below `lg`) when jumped to.
 */
export const SettingsSection: FC<SettingsSectionProps> = ({
  id,
  title,
  description,
  action,
  wide,
  children,
  className,
}) => (
  <section
    id={id}
    aria-labelledby={`${id}-heading`}
    data-settings-section
    className={cn(
      "flex scroll-mt-28 flex-col gap-4 md:scroll-mt-32 @4xl/settings:scroll-mt-20",
      !wide && "max-w-5xl"
    )}
  >
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-prose flex-1 basis-64">
        <h2 id={`${id}-heading`} className="text-lg font-semibold tracking-tight text-balance">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-pretty text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </header>
    <div className={cn(SETTINGS_CARD_CLASS, className)}>{children}</div>
  </section>
);

type SettingsRowProps = {
  label: ReactNode;
  hint?: ReactNode;
  /** Id of the control the label names; renders a `<label>`. */
  htmlFor?: string;
  /** Id for the label text when the control is a group (`aria-labelledby`). */
  labelId?: string;
  className?: string;
  children?: ReactNode;
};

/**
 * Form row of a settings card: label and help text on the left and the
 * control on the right once the card is wide enough, stacked below that.
 */
export const SettingsRow: FC<SettingsRowProps> = ({
  label,
  hint,
  htmlFor,
  labelId,
  className,
  children,
}) => {
  const labelClass = "text-sm font-medium";

  return (
    <div className={cn(SETTINGS_ROW_CLASS, className)}>
      <div className="flex min-w-0 flex-col gap-1">
        {htmlFor ? (
          <label htmlFor={htmlFor} id={labelId} className={labelClass}>
            {label}
          </label>
        ) : (
          <p id={labelId} className={labelClass}>
            {label}
          </p>
        )}
        {hint && <div className="text-[13px] text-pretty text-muted-foreground">{hint}</div>}
      </div>
      {children !== undefined && <div className="min-w-0">{children}</div>}
    </div>
  );
};

/**
 * Save bar at the foot of a settings form card: the unsaved-changes status
 * on the left and the actions on the right.
 */
export const SettingsFormFooter: FC<{ dirty: boolean; children: ReactNode }> = ({
  dirty,
  children,
}) => (
  <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2 px-4 py-3 @2xl:px-5">
    <p role="status" className="mr-auto text-[13px] text-muted-foreground">
      {dirty ? "Unsaved changes" : "All changes saved"}
    </p>
    <div className="flex items-center gap-2">{children}</div>
  </div>
);
