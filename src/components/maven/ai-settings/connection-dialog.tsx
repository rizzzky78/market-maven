"use client";

import { FC, FormEvent, ReactNode, useState, useTransition } from "react";
import { CircleAlert, CircleCheck, ExternalLink, Loader2, PlugZap, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type ConnectionTestResult,
  type ConnectionView,
  MAX_CUSTOM_HEADERS,
} from "@/lib/agents/ai-settings-schema";
import {
  getPreset,
  needsBaseURL,
  PROVIDER_GROUP_LABELS,
  type ProviderGroup,
  type ProviderId,
  providerIds,
} from "@/lib/agents/providers";
import { saveConnection, testConnection } from "@/lib/service/ai-settings/actions";
import { cn } from "@/lib/utils";
import {
  ghostActionClass,
  iconButtonClass,
  neutralActionClass,
  secondaryActionClass,
  tokenClass,
} from "@/components/maven/tool-tile";
import { CHECKBOX_CLASS, SETTINGS_DIALOG_CLASS } from "./settings-section";

/** A header row; `hint` marks a stored value kept while `value` stays empty. */
type HeaderRow = { key: string; name: string; value: string; hint?: string };

type Draft = {
  label: string;
  provider: ProviderId;
  apiKey: string;
  baseURL: string;
  structuredOutputs: boolean;
  headers: HeaderRow[];
};

const rowKey = () => crypto.randomUUID();

const GROUPS = Object.keys(PROVIDER_GROUP_LABELS) as ProviderGroup[];

const toDraft = (connection?: ConnectionView): Draft => {
  const provider = connection?.provider ?? "openrouter";
  return {
    label: connection?.label ?? "",
    provider,
    apiKey: "",
    baseURL: connection?.baseURL ?? "",
    structuredOutputs:
      connection?.structuredOutputs ?? getPreset(provider).structuredOutputs ?? true,
    headers: (connection?.headers ?? []).map(({ name, hint }) => ({
      key: rowKey(),
      name,
      value: "",
      hint,
    })),
  };
};

/** Header rows to send; fully empty rows are dropped. */
const headerInput = (rows: HeaderRow[]) =>
  rows
    .filter((row) => row.name.trim() || row.value.trim())
    .map(({ name, value }) => ({ name: name.trim(), value: value.trim() }));

const testSummary = ({ latencyMs, via, models }: ConnectionTestResult) =>
  via === "generate"
    ? `Connected in ${latencyMs} ms. The endpoint answered a test request.`
    : `Connected in ${latencyMs} ms. ${
        models.length > 0
          ? `${models.length} models available.`
          : "The provider listed no models; type the model id yourself."
      }`;

type ConnectionDialogProps = {
  /** Edits this connection; adds a new one when absent */
  connection?: ConnectionView;
  /** Receives the models listed by a successful test */
  onModels: (connectionId: string, models: string[]) => void;
  children: ReactNode;
};

/**
 * Adds or edits a provider connection. The key is sent to the server once and
 * stored encrypted; on edit, leaving it empty keeps the stored key (and an
 * empty header value keeps that header's stored value). "Test connection"
 * lists the provider's models, or sends a one-token request to a model the
 * user names when the endpoint has no model list, and shows the latency.
 */
export const ConnectionDialog: FC<ConnectionDialogProps> = ({
  connection,
  onModels,
  children,
}) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => toDraft(connection));
  const [error, setError] = useState<string | null>(null);
  const [tested, setTested] = useState<ConnectionTestResult | null>(null);
  /** Set when the endpoint lists no models and the test needs a model id */
  const [testModel, setTestModel] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [testing, startTesting] = useTransition();

  const preset = getPreset(draft.provider);
  const custom = needsBaseURL(draft.provider);
  const isEdit = !!connection;

  const update = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(null);
    setTested(null);
  };

  const updateHeader = (key: string, patch: Partial<HeaderRow>) =>
    update({
      headers: draft.headers.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    });

  const onOpenChange = (next: boolean) => {
    if (next) {
      setDraft(toDraft(connection));
      setError(null);
      setTested(null);
      setTestModel(null);
    }
    setOpen(next);
  };

  const onProviderChange = (provider: ProviderId) => {
    const next = getPreset(provider);
    update({
      provider,
      structuredOutputs: next.structuredOutputs ?? true,
      label:
        !draft.label || draft.label === getPreset(draft.provider).label
          ? next.label
          : draft.label,
    });
  };

  const onTest = () => {
    startTesting(async () => {
      const result = await testConnection({
        id: connection?.id,
        provider: draft.provider,
        apiKey: draft.apiKey || undefined,
        baseURL: custom ? draft.baseURL : null,
        headers: headerInput(draft.headers),
        model: testModel?.trim() || undefined,
      });

      if (!result.ok) {
        setError(result.error);
        if ("needsModel" in result) setTestModel((m) => m ?? "");
        return;
      }
      setError(null);
      setTested(result.data);
      if (connection && result.data.models.length > 0) {
        onModels(connection.id, result.data.models);
      }
    });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    startSaving(async () => {
      const result = await saveConnection({
        id: connection?.id,
        label: draft.label || preset.label,
        provider: draft.provider,
        apiKey: draft.apiKey || undefined,
        baseURL: custom ? draft.baseURL : null,
        structuredOutputs:
          preset.kind === "openai-compatible" ? draft.structuredOutputs : null,
        headers: headerInput(draft.headers),
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (tested && tested.models.length > 0) onModels(result.data.id, tested.models);
      toast.success(isEdit ? "Connection updated" : "Connection added");
      setOpen(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className={cn(SETTINGS_DIALOG_CLASS, "max-h-[90dvh] overflow-y-auto sm:max-w-lg")}>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit connection" : "Add connection"}</DialogTitle>
            <DialogDescription>
              Your key is encrypted before it is stored and is only used for
              your own requests. Maven never shows it again.
            </DialogDescription>
          </DialogHeader>

          <Field id="connection-provider" label="Provider">
            <Select
              value={draft.provider}
              onValueChange={(value) => onProviderChange(value as ProviderId)}
            >
              <SelectTrigger id="connection-provider" data-testid="connection-provider">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GROUPS.map((group) => (
                  <SelectGroup key={group}>
                    <SelectLabel>{PROVIDER_GROUP_LABELS[group]}</SelectLabel>
                    {providerIds
                      .filter((id) => getPreset(id).group === group)
                      .map((id) => (
                        <SelectItem key={id} value={id} data-testid={`provider-option-${id}`}>
                          {getPreset(id).label}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field id="connection-label" label="Name" hint="Shown when you pick a model for a tool.">
            <Input
              id="connection-label"
              data-testid="connection-label"
              maxLength={60}
              placeholder={preset.label}
              value={draft.label}
              onChange={(e) => update({ label: e.target.value })}
            />
          </Field>

          {custom && (
            <Field
              id="connection-base-url"
              label="Base URL"
              hint={
                preset.kind === "anthropic-compatible"
                  ? "An Anthropic Messages API over HTTPS, including the version, such as https://api.example.com/anthropic/v1"
                  : "An OpenAI-compatible API over HTTPS, such as https://api.example.com/v1"
              }
            >
              <Input
                id="connection-base-url"
                data-testid="connection-base-url"
                type="url"
                inputMode="url"
                placeholder="https://api.example.com/v1"
                value={draft.baseURL}
                onChange={(e) => update({ baseURL: e.target.value })}
                required
              />
            </Field>
          )}

          {!custom && preset.baseURL && (
            <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              Endpoint
              <span className={cn(tokenClass, "whitespace-normal break-all")}>{preset.baseURL}</span>
            </p>
          )}

          <Field
            id="connection-api-key"
            label="API key"
            hint={
              <>
                {isEdit && <span>Stored key {connection.apiKeyHint}. Leave empty to keep it. </span>}
                {preset.keyUrl && (
                  <a
                    href={preset.keyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground"
                  >
                    Get a {preset.label} key
                    <ExternalLink className="size-3" aria-hidden />
                  </a>
                )}
              </>
            }
          >
            <Input
              id="connection-api-key"
              data-testid="connection-api-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={draft.apiKey}
              onChange={(e) => update({ apiKey: e.target.value })}
              required={!isEdit}
            />
          </Field>

          {preset.kind === "openai-compatible" && (
            <label className="flex items-start gap-2.5 text-sm">
              <Checkbox
                checked={draft.structuredOutputs}
                onCheckedChange={(checked) => update({ structuredOutputs: checked === true })}
                className={cn(CHECKBOX_CLASS, "mt-0.5")}
              />
              <span>
                Supports JSON schema outputs
                <span className="block text-xs text-muted-foreground">
                  Turn off for APIs that only offer JSON mode (Maven then asks
                  for plain JSON and validates it).
                </span>
              </span>
            </label>
          )}

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium leading-none">Custom headers</legend>
            <p className="text-xs text-muted-foreground">
              Sent with every request to this provider, such as an organization or
              project id. Values are encrypted like the key.
              {isEdit && " Leave a stored value empty to keep it."}
            </p>
            {draft.headers.map((row, index) => (
              <div key={row.key} className="flex items-center gap-2">
                <Input
                  aria-label={`Header ${index + 1} name`}
                  data-testid="connection-header-name"
                  placeholder="X-Header-Name"
                  maxLength={64}
                  spellCheck={false}
                  autoComplete="off"
                  value={row.name}
                  onChange={(e) => updateHeader(row.key, { name: e.target.value })}
                  className="flex-1 font-mono text-xs"
                />
                <Input
                  aria-label={`Header ${index + 1} value`}
                  data-testid="connection-header-value"
                  type="password"
                  placeholder={row.hint ? `Stored ${row.hint}` : "Value"}
                  maxLength={2000}
                  spellCheck={false}
                  autoComplete="off"
                  value={row.value}
                  onChange={(e) => updateHeader(row.key, { value: e.target.value })}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={iconButtonClass}
                  aria-label={`Remove header ${row.name || index + 1}`}
                  onClick={() =>
                    update({ headers: draft.headers.filter((h) => h.key !== row.key) })
                  }
                >
                  <X className="size-4" aria-hidden />
                </Button>
              </div>
            ))}
            {draft.headers.length < MAX_CUSTOM_HEADERS && (
              <Button
                type="button"
                variant="ghost"
                className={cn(ghostActionClass, "-ml-3 self-start")}
                data-testid="connection-add-header"
                onClick={() =>
                  update({
                    headers: [...draft.headers, { key: rowKey(), name: "", value: "" }],
                  })
                }
              >
                <Plus className="size-4" aria-hidden />
                Add header
              </Button>
            )}
          </fieldset>

          {testModel !== null && (
            <Field
              id="connection-test-model"
              label="Model to test"
              hint="Sends a one-token request to this model."
            >
              <Input
                id="connection-test-model"
                placeholder="model-id"
                maxLength={200}
                spellCheck={false}
                autoComplete="off"
                value={testModel}
                onChange={(e) => setTestModel(e.target.value)}
              />
            </Field>
          )}

          {tested && (
            <p className="flex items-start gap-2 text-sm text-success" role="status" data-testid="connection-tested">
              <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              {testSummary(tested)}
            </p>
          )}

          {error && (
            <p className="flex items-start gap-2 text-sm text-destructive" role="alert" data-testid="connection-error">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              className={secondaryActionClass}
              onClick={onTest}
              data-testid="connection-test"
              disabled={
                testing ||
                saving ||
                (!draft.apiKey && !isEdit) ||
                (testModel !== null && !testModel.trim())
              }
            >
              {testing ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <PlugZap className="size-4" aria-hidden />}
              Test connection
            </Button>
            <Button type="submit" className={neutralActionClass} disabled={saving || testing} data-testid="connection-save">
              {saving && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
              {isEdit ? "Save changes" : "Add connection"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export const Field: FC<{
  id: string;
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}> = ({ id, label, hint, children }) => (
  <div className="flex flex-col gap-1.5">
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
  </div>
);
