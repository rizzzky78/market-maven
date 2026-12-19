import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  AI_SETTINGS_SECTIONS,
  SECTION_NAV_CLASS,
  SETTINGS_CARD_CLASS,
  SETTINGS_CONTENT_CLASS,
  SETTINGS_LAYOUT_CLASS,
  SETTINGS_ROW_CLASS,
} from "./settings-section";

/** Card of placeholder rows; bars one step darker so they read on the fill. */
const cardClass = cn(SETTINGS_CARD_CLASS, "[&_.animate-pulse]:bg-foreground/10");

/** Heading row of a section: title, description and an optional action. */
const SectionHeader = ({ action = false }: { action?: boolean }) => (
  <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
    <div className="flex max-w-prose flex-1 basis-64 flex-col gap-2">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-2/3" />
    </div>
    {action && <Skeleton className="h-9 w-40 rounded-full pointer-coarse:h-11" />}
  </div>
);

/** Form row: label and help on the left, a control on the right. */
const RowSkeleton = ({ control = "h-9" }: { control?: string }) => (
  <div className={SETTINGS_ROW_CLASS}>
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-3 w-full max-w-64" />
    </div>
    <Skeleton className={cn("w-full rounded-md", control)} />
  </div>
);

/**
 * Placeholder of the AI settings page: the section nav, then the
 * connections, models and chat behavior sections as tonal cards.
 */
export const AiSettingsSkeleton = () => (
  <div className={SETTINGS_LAYOUT_CLASS} aria-busy="true" aria-label="Loading AI settings">
    <div className={SECTION_NAV_CLASS}>
      {AI_SETTINGS_SECTIONS.map((section) => (
        <div key={section.id} className="flex h-9 shrink-0 items-center px-3 pointer-coarse:h-11">
          <Skeleton className="h-3.5 w-20" />
        </div>
      ))}
    </div>

    <div className={SETTINGS_CONTENT_CLASS}>
      <div className="flex max-w-5xl flex-col gap-4">
        <SectionHeader action />
        <div className={cardClass}>
          <div className="flex items-start gap-3 p-4 @2xl:p-5">
            <Skeleton className="size-10 shrink-0 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-56 max-w-full" />
              <Skeleton className="h-5 w-64 max-w-full rounded-md" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex max-w-5xl flex-col gap-4">
        <SectionHeader />
        <div className={cardClass}>
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      </div>

      <div className="flex max-w-5xl flex-col gap-4">
        <SectionHeader />
        <div className={cardClass}>
          <RowSkeleton control="h-28" />
          <RowSkeleton control="h-32" />
        </div>
      </div>
    </div>
  </div>
);
