"use client";

import { useModelPickerStore } from "@/components/hooks/model-picker-store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPreset } from "@/lib/agents/providers";
import { fetchConnectionModels } from "@/lib/service/ai-settings/actions";
import {
  listPickerConnections,
  type PickerConnection,
} from "@/lib/service/ai-settings/picker-actions";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, Cpu, Loader2, Settings2 } from "lucide-react";
import Link from "next/link";
import {
  type FC,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import useSWR from "swr";

const SETTINGS_PATH = "/chat/settings";
const MAX_MODEL_ID = 200;

/** Model lists call the provider live: no refetch on focus, no retry of a failed list. */
const SWR_OPTIONS = { revalidateOnFocus: false, shouldRetryOnError: false } as const;

const loadConnections = async () => {
  const result = await listPickerConnections();
  if (!result.ok) throw new Error(result.error);
  return result.data;
};

const loadModels = async (connection: PickerConnection) => {
  const result = await fetchConnectionModels({
    id: connection.id,
    provider: connection.provider,
    baseURL: connection.baseURL,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
};

const noopSubscribe = () => () => {};

/** False during SSR and hydration, so the persisted pick never causes a hydration mismatch. */
const useHydrated = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

/**
 * Ghost dropdown button of the composer toolbar (tools, source, model): icon,
 * label and chevron on a transparent pill, tinted while its menu is open.
 * 32px with a pointer; the invisible `after` box grows the hit area to 44px
 * on touch without changing the row height.
 */
export const composerMenuButtonClass =
  "relative h-8 min-w-0 shrink-0 gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-muted-foreground shadow-none after:absolute after:inset-x-0 after:-inset-y-1.5 hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-foreground/5 data-[state=open]:text-foreground pointer-fine:after:hidden [&_svg]:shrink-0";

type ModelPickerProps = {
  className?: string;
};

/**
 * Composer toolbar dropdown that picks the model the next chat message runs on: Maven's
 * default models, or a model of one of the user's own connections. The pick
 * is kept per browser and sent as `modelOverride` by `MavenChatProvider`.
 * Without connections it links to AI settings.
 */
export const ModelPicker: FC<ModelPickerProps> = ({ className }) => {
  const hydrated = useHydrated();
  const storedSelection = useModelPickerStore((s) => s.selection);
  const setSelection = useModelPickerStore((s) => s.setSelection);
  const selection = hydrated ? storedSelection : null;
  const [open, setOpen] = useState(false);

  const {
    data: connections,
    error,
    isLoading,
    mutate,
  } = useSWR("model-picker-connections", loadConnections, SWR_OPTIONS);

  /** A pick whose connection was deleted falls back to Maven default. */
  useEffect(() => {
    if (
      connections &&
      storedSelection &&
      !connections.some((c) => c.id === storedSelection.connectionId)
    ) {
      setSelection(null);
    }
  }, [connections, setSelection, storedSelection]);

  const selectedConnection = selection
    ? connections?.find((c) => c.id === selection.connectionId)
    : undefined;
  const providerLabel = selectedConnection
    ? getPreset(selectedConnection.provider).label
    : "Maven";

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    /** Picks up connections added or removed in AI settings since the last load. */
    if (next) void mutate();
  };

  const pick = (next: { connectionId: string; model: string } | null) => {
    setSelection(next);
    setOpen(false);
  };

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            composerMenuButtonClass,
            "max-w-56",
            selection && "text-foreground",
            className
          )}
          aria-label={
            selection ? `Model: ${selection.model} on ${providerLabel}` : "Model: Maven default"
          }
          data-testid="model-picker"
        >
          <Cpu className="size-4" aria-hidden />
          {selection ? (
            <>
              <span className="hidden text-muted-foreground sm:inline">{providerLabel}</span>
              <span className="truncate">{selection.model}</span>
            </>
          ) : (
            <span className="truncate">Maven default</span>
          )}
          <ChevronDown className="size-3.5 opacity-70" aria-hidden />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" side="top" className="w-64">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Model for your next message
        </DropdownMenuLabel>
        <DropdownMenuItem
          onSelect={() => pick(null)}
          className="gap-2"
          data-testid="model-picker-default"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span>Maven default</span>
            <span className="text-xs text-muted-foreground">Your AI settings decide</span>
          </span>
          {!selection && <Check className="size-4" aria-hidden />}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {isLoading && (
          <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
            Loading your connections
          </div>
        )}

        {error && !connections && (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">{error.message}</p>
        )}

        {connections?.length === 0 && (
          <DropdownMenuItem asChild>
            <Link href={SETTINGS_PATH} className="flex flex-col items-start gap-0.5">
              <span>Connect your own model</span>
              <span className="text-xs text-muted-foreground">
                Add a provider key in AI settings to pick its models here.
              </span>
            </Link>
          </DropdownMenuItem>
        )}

        {connections?.map((connection) => (
          <DropdownMenuSub key={connection.id}>
            <DropdownMenuSubTrigger
              className="gap-2"
              data-testid={`model-picker-connection-${connection.id}`}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{connection.label}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {getPreset(connection.provider).label}
                </span>
              </span>
              {selection?.connectionId === connection.id && (
                <Check className="size-4" aria-hidden />
              )}
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-72 p-0">
                <ConnectionModels
                  connection={connection}
                  selectedModel={
                    selection?.connectionId === connection.id ? selection.model : null
                  }
                  onPick={(model) => pick({ connectionId: connection.id, model })}
                />
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
        ))}

        {!!connections?.length && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={SETTINGS_PATH} className="gap-2 text-muted-foreground">
                <Settings2 className="size-4" aria-hidden />
                Manage AI settings
              </Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

type ConnectionModelsProps = {
  connection: PickerConnection;
  selectedModel: string | null;
  onPick: (model: string) => void;
};

/**
 * One connection's models: the provider's list (fetched when this submenu
 * first opens, then cached), led by the models already assigned to a role.
 * The input filters the list, and Enter uses its text as a model id.
 */
const ConnectionModels: FC<ConnectionModelsProps> = ({
  connection,
  selectedModel,
  onPick,
}) => {
  const [query, setQuery] = useState("");
  /** Keyed by what the provider call depends on, so an edited connection lists again. */
  const { data, error, isLoading } = useSWR(
    ["connection-models", connection.id, connection.provider, connection.baseURL],
    () => loadModels(connection),
    SWR_OPTIONS
  );

  const models = useMemo(() => {
    const all = [...new Set([...connection.models, ...(data ?? [])])];
    const q = query.trim().toLowerCase();
    return q ? all.filter((m) => m.toLowerCase().includes(q)) : all;
  }, [connection.models, data, query]);

  const typed = query.trim();

  /** Keeps keys in the input: the menu's typeahead would otherwise move focus away. */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") return;
    event.stopPropagation();
    if (event.key === "Enter" && typed) {
      event.preventDefault();
      onPick(typed);
    }
  };

  return (
    <div className="flex flex-col">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKeyDown}
        maxLength={MAX_MODEL_ID}
        placeholder="Filter or type a model id"
        aria-label={`Model id for ${connection.label}`}
        className="h-9 w-full border-b bg-transparent px-3 text-sm outline-hidden placeholder:text-muted-foreground"
      />

      <div className="max-h-72 overflow-y-auto p-1">
        {isLoading && (
          <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
            Loading models
          </div>
        )}

        {error && (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">
            Model list unavailable: {error.message}. Type a model id instead.
          </p>
        )}

        {models.map((model) => (
          <DropdownMenuItem
            key={model}
            onSelect={() => onPick(model)}
            className="gap-2"
            data-testid={`model-option-${model}`}
          >
            <span className="min-w-0 flex-1 truncate">{model}</span>
            {model === selectedModel && <Check className="size-4" aria-hidden />}
          </DropdownMenuItem>
        ))}

        {typed && !models.includes(typed) && (
          <DropdownMenuItem onSelect={() => onPick(typed)} className="gap-2">
            <span className="min-w-0 flex-1 truncate">
              Use <span className="font-medium">{typed}</span>
            </span>
          </DropdownMenuItem>
        )}

        {!isLoading && !error && models.length === 0 && !typed && (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">
            No models listed. Type a model id.
          </p>
        )}
      </div>
    </div>
  );
};
