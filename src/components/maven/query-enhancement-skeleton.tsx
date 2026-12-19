import { FC } from "react";
import { LucideIcon, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Placeholder of a collapsed `SubStepTile`: same line, pending status. */
export const SubStepTileSkeleton: FC<{
  icon: LucideIcon;
  label: string;
  statusWidth: string;
}> = ({ icon: Icon, label, statusWidth }) => (
  <div
    role="status"
    className="flex min-h-7 w-full items-center gap-2 text-[13px]"
  >
    <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
    <span className="shrink-0 font-medium">
      {label}
      <span className="sr-only">, in progress</span>
    </span>
    <Skeleton className={cn("h-4 min-w-0 rounded-md", statusWidth)} />
    <Skeleton className="size-6 rounded-full" />
  </div>
);

export const QueryEnhancementSkeleton: FC = () => (
  <SubStepTileSkeleton icon={Sparkles} label="Query enhancement" statusWidth="w-28" />
);
