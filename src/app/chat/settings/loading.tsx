import { AiSettingsSkeleton } from "@/components/maven/ai-settings/ai-settings-skeleton";
import { AppHeader } from "@/components/maven/app-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function AiSettingsLoading() {
  return (
    <>
      <AppHeader title="AI settings" />
      <div className="@container/settings w-full px-4 pt-2 pb-16 md:px-6 lg:px-8 lg:pt-4">
        <div className="mb-2 flex h-5 items-center @4xl/settings:mb-8">
          <Skeleton className="h-3.5 w-full max-w-xl" />
        </div>
        <AiSettingsSkeleton />
      </div>
    </>
  );
}
