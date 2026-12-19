"use client";

import { FC, useTransition } from "react";
import { Loader2, Pencil, Plug, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  ghostActionClass,
  neutralActionClass,
  ResultCardIcon,
  secondaryActionClass,
  tokenClass,
} from "@/components/maven/tool-tile";
import type { AssignmentView, ConnectionView } from "@/lib/agents/ai-settings-schema";
import { getPreset, PROVIDER_GROUP_LABELS } from "@/lib/agents/providers";
import { deleteConnection, fetchConnectionModels } from "@/lib/service/ai-settings/actions";
import { cn } from "@/lib/utils";
import { ConnectionDialog } from "./connection-dialog";
import { destructiveActionClass, SETTINGS_DIALOG_CLASS, SettingsSection } from "./settings-section";

type ConnectionsSectionProps = {
  connections: ConnectionView[];
  assignments: AssignmentView[];
  modelCache: Record<string, string[]>;
  onModels: (connectionId: string, models: string[]) => void;
};

/** The user's provider connections: add, edit, test and remove. */
export const ConnectionsSection: FC<ConnectionsSectionProps> = ({
  connections,
  assignments,
  modelCache,
  onModels,
}) => (
  <SettingsSection
    id="connections"
    title="Connections"
    description="Connect official APIs or any OpenAI- or Anthropic-compatible endpoint, such as DeepSeek, Qwen, Kimi or GLM. Without a connection, Maven runs on its own Gemini models."
    action={
      <ConnectionDialog onModels={onModels}>
        <Button className={neutralActionClass} data-testid="add-connection">
          <Plus className="size-4" aria-hidden />
          Add connection
        </Button>
      </ConnectionDialog>
    }
  >
    {connections.length === 0 ? (
      <div className="flex items-center gap-3 p-4 @2xl:p-5">
        <ResultCardIcon icon={Plug} />
        <div className="min-w-0">
          <p className="text-sm font-medium">No connections yet</p>
          <p className="text-[13px] text-muted-foreground">
            Add one to run Maven on your own provider and pick models per tool.
          </p>
        </div>
      </div>
    ) : (
      <ul className="flex flex-col divide-y divide-background">
        {connections.map((connection) => (
          <ConnectionRow
            key={connection.id}
            connection={connection}
            usedBy={assignments.filter((a) => a.connectionId === connection.id).length}
            modelCount={modelCache[connection.id]?.length}
            onModels={onModels}
          />
        ))}
      </ul>
    )}
  </SettingsSection>
);

const ConnectionRow: FC<{
  connection: ConnectionView;
  usedBy: number;
  modelCount?: number;
  onModels: (connectionId: string, models: string[]) => void;
}> = ({ connection, usedBy, modelCount, onModels }) => {
  const [testing, startTesting] = useTransition();
  const [deleting, startDeleting] = useTransition();
  const preset = getPreset(connection.provider);
  const endpoint = connection.baseURL ?? preset.baseURL;

  const onTest = () =>
    startTesting(async () => {
      const result = await fetchConnectionModels({
        id: connection.id,
        provider: connection.provider,
        baseURL: connection.baseURL,
      });
      if (!result.ok) {
        toast.error(`${connection.label}: ${result.error}`);
        return;
      }
      onModels(connection.id, result.data);
      toast.success(`${connection.label} is working`, {
        description: `${result.data.length} models available`,
      });
    });

  const onDelete = () =>
    startDeleting(async () => {
      const result = await deleteConnection(connection.id);
      if (result.ok) toast.success("Connection removed");
      else toast.error(result.error);
    });

  return (
    <li
      className="flex flex-col gap-3 p-4 @2xl:flex-row @2xl:items-center @2xl:gap-6 @2xl:p-5"
      data-testid="connection-item"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <ResultCardIcon icon={Plug} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-medium">{connection.label}</p>
            <p className="text-[13px] text-muted-foreground tabular-nums">
              {preset.label}
              {preset.label !== PROVIDER_GROUP_LABELS[preset.group] &&
                ` · ${PROVIDER_GROUP_LABELS[preset.group]}`}
              {usedBy > 0 && ` · used by ${usedBy} ${usedBy === 1 ? "role" : "roles"}`}
              {modelCount !== undefined && ` · ${modelCount} models`}
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap gap-1.5">
            <span className={cn(tokenClass, "bg-background")}>Key {connection.apiKeyHint}</span>
            {endpoint && (
              <span className={cn(tokenClass, "bg-background")} title={endpoint}>
                {endpoint}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="-ml-3 flex shrink-0 flex-wrap items-center gap-1 @2xl:ml-0">
        <Button variant="ghost" className={ghostActionClass} onClick={onTest} disabled={testing}>
          {testing ? (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
          ) : (
            <RefreshCw className="size-4" aria-hidden />
          )}
          Test
        </Button>
        <ConnectionDialog connection={connection} onModels={onModels}>
          <Button variant="ghost" className={ghostActionClass}>
            <Pencil className="size-4" aria-hidden />
            Edit
          </Button>
        </ConnectionDialog>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              className={cn(ghostActionClass, "text-destructive hover:bg-destructive/10 hover:text-destructive")}
              disabled={deleting}
              data-testid="connection-remove"
            >
              <Trash2 className="size-4" aria-hidden />
              Remove
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className={SETTINGS_DIALOG_CLASS}>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {connection.label}?</AlertDialogTitle>
              <AlertDialogDescription>
                The stored key is deleted.
                {usedBy > 0 &&
                  ` ${usedBy} ${usedBy === 1 ? "role uses" : "roles use"} this connection and will go back to the default model.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel className={cn(secondaryActionClass, "mt-0 border-0")}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                className={destructiveActionClass}
                data-testid="connection-remove-confirm"
              >
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
};
