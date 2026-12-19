import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  AI_SETTINGS_SECTIONS,
  SECTION_NAV_CLASS,
  SETTINGS_TILE_CLASS,
  settingsTileWidth,
} from "./settings-tile";

/** Heading row of a section tile: title, description and optional action. */
const TileHeader = ({ action = false }: { action?: boolean }) => (
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="flex w-full max-w-prose flex-1 basis-64 flex-col gap-2">
      <Skeleton className="h-6 w-36" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
    {action && <Skeleton className="h-8 w-36 rounded-full" />}
  </div>
);

/**
 * Placeholder of the AI settings page: the section nav, the connections and
 * models tiles in the form column, and the wide usage tile.
 */
export const AiSettingsSkeleton = () => (
  <div className="flex w-full flex-col gap-4" aria-busy="true" aria-label="Loading AI settings">
    <div className={SECTION_NAV_CLASS}>
      {AI_SETTINGS_SECTIONS.map((section) => (
        <Skeleton key={section.id} className="h-9 w-24 shrink-0 rounded-full" />
      ))}
    </div>

    <div className={cn(SETTINGS_TILE_CLASS, settingsTileWidth(), "flex flex-col gap-6")}>
      <TileHeader action />
      <div className="flex flex-col divide-y">
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
        ))}
      </div>
    </div>

    <div className={cn(SETTINGS_TILE_CLASS, settingsTileWidth(), "flex flex-col gap-6")}>
      <TileHeader />
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-72 max-w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>

    <div className={cn(SETTINGS_TILE_CLASS, settingsTileWidth(true), "flex flex-col gap-8")}>
      <TileHeader action />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    </div>
  </div>
);
