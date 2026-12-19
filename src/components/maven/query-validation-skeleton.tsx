import { FC } from "react";
import { SearchCheck } from "lucide-react";
import { SubStepTileSkeleton } from "@/components/maven/query-enhancement-skeleton";

export const QueryValidationSkeleton: FC = () => (
  <SubStepTileSkeleton icon={SearchCheck} label="Query validation" statusWidth="w-16" />
);
