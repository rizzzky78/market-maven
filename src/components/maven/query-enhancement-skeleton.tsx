import { FC } from "react";
import { LucideIcon, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Placeholder of a collapsed `SubStepTile`: same row, pending status. */
export const SubStepTileSkeleton: FC<{
  icon: LucideIcon;
  label: string;
  statusWidth: string;
}> = ({ icon: Icon, label, statusWidth }) => (
  <div
    role="status"
    className="flex min-h-11 w-full items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-card-foreground"
  >
    <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    <span className="shrink-0 text-[13px] font-medium">
      {label}
      <span className="sr-only">, in progress</span>
    </span>
    <Skeleton className={cn("ml-auto h-5 min-w-0 rounded-full", statusWidth)} />
    <Skeleton className="size-7 rounded-full" />
  </div>
);

export const QueryEnhancementSkeleton: FC = () => (
  <SubStepTileSkeleton icon={Sparkles} label="Query enhancement" statusWidth="w-28" />
);
