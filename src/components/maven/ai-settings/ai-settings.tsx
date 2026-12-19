"use client";

import { FC, useCallback, useState } from "react";
import type {
  AssignmentView,
  ConnectionView,
  Preferences,
  UsageSummary,
} from "@/lib/agents/ai-settings-schema";
import { AccountSection, type AccountView } from "./account-section";
import { ConnectionsSection } from "./connections-section";
import { ModelsSection } from "./models-section";
import { PreferencesSection } from "./preferences-section";
import { AI_SETTINGS_SECTIONS, SECTION_NAV_CLASS } from "./settings-tile";
import { UsageSection } from "./usage-section";

type AiSettingsProps = {
  connections: ConnectionView[];
  assignments: AssignmentView[];
  preferences: Preferences;
  usage: UsageSummary;
  account: AccountView;
};

/**
 * AI settings as a column of section tiles with a sticky jump nav. Data
 * comes from the server and refreshes after each server action; model lists
 * fetched by "Test" are kept here so the Models tile can suggest them.
 */
export const AiSettings: FC<AiSettingsProps> = ({
  connections,
  assignments,
  preferences,
  usage,
  account,
}) => {
  const [modelCache, setModelCache] = useState<Record<string, string[]>>({});

  const onModels = useCallback(
    (connectionId: string, models: string[]) =>
      setModelCache((cache) => ({ ...cache, [connectionId]: models })),
    []
  );

  return (
    <div className="flex w-full flex-col gap-4">
      <nav aria-label="Settings sections" className={SECTION_NAV_CLASS}>
        {AI_SETTINGS_SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-medium text-muted-foreground transition-colors duration-100 hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:min-h-11"
          >
            {section.label}
          </a>
        ))}
      </nav>

      <ConnectionsSection
        connections={connections}
        assignments={assignments}
        modelCache={modelCache}
        onModels={onModels}
      />
      <ModelsSection connections={connections} assignments={assignments} modelCache={modelCache} />
      <PreferencesSection part="behavior" preferences={preferences} />
      <PreferencesSection part="analysis" preferences={preferences} />
      <UsageSection summary={usage} preferences={preferences} />
      <AccountSection account={account} />
    </div>
  );
};
