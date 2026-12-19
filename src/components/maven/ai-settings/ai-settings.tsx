"use client";

import { FC, useCallback, useEffect, useRef, useState } from "react";
import type {
  AssignmentView,
  ConnectionView,
  Preferences,
  UsageSummary,
} from "@/lib/agents/ai-settings-schema";
import { AccountSection, type AccountView } from "./account-section";
import { AppearanceSection } from "./appearance-section";
import { ConnectionsSection } from "./connections-section";
import { ModelsSection } from "./models-section";
import { PreferencesSection } from "./preferences-section";
import {
  AI_SETTINGS_SECTIONS,
  type AiSettingsSectionId,
  SECTION_NAV_CLASS,
  SECTION_NAV_ITEM_CLASS,
  SETTINGS_CONTENT_CLASS,
  SETTINGS_LAYOUT_CLASS,
} from "./settings-section";
import { UsageSection } from "./usage-section";

type AiSettingsProps = {
  connections: ConnectionView[];
  assignments: AssignmentView[];
  preferences: Preferences;
  usage: UsageSummary;
  account: AccountView;
};

/**
 * AI settings in the chat panel language: a section nav (left column from
 * `lg`, a scrolling row below it) beside the stacked section cards. Data
 * comes from the server and refreshes after each server action; model lists
 * fetched by "Test" are kept here so the Models section can suggest them.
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
    <div className={SETTINGS_LAYOUT_CLASS}>
      <SectionNav />
      <div className={SETTINGS_CONTENT_CLASS}>
        <ConnectionsSection
          connections={connections}
          assignments={assignments}
          modelCache={modelCache}
          onModels={onModels}
        />
        <ModelsSection connections={connections} assignments={assignments} modelCache={modelCache} />
        <PreferencesSection part="behavior" preferences={preferences} />
        <PreferencesSection part="analysis" preferences={preferences} />
        <AppearanceSection />
        <UsageSection summary={usage} preferences={preferences} />
        <AccountSection account={account} />
      </div>
    </div>
  );
};

/**
 * Section the reader is in: the last section whose top has passed a line a
 * third of the way down the viewport, or the last section once the page is
 * scrolled to its end. A section picked in the nav stays
 * active while it is on screen, until the reader scrolls themselves, so a
 * short last section can still be selected.
 */
const useActiveSection = () => {
  const [active, setActive] = useState<AiSettingsSectionId>(AI_SETTINGS_SECTIONS[0].id);
  const picked = useRef<AiSettingsSectionId | null>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      if (picked.current) {
        const rect = document.getElementById(picked.current)?.getBoundingClientRect();
        if (rect && rect.top < window.innerHeight && rect.bottom > 0) {
          setActive(picked.current);
          return;
        }
        picked.current = null;
      }

      /** At the very bottom, short last sections never reach the line. */
      const atEnd =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atEnd && window.scrollY > 0) {
        setActive(AI_SETTINGS_SECTIONS[AI_SETTINGS_SECTIONS.length - 1].id);
        return;
      }

      const line = window.innerHeight / 3;
      let current: AiSettingsSectionId = AI_SETTINGS_SECTIONS[0].id;
      for (const { id } of AI_SETTINGS_SECTIONS) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = id;
      }
      setActive(current);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    /** The reader took over scrolling, so the spy follows them again. */
    const release = () => {
      picked.current = null;
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchstart", release, { passive: true });
    window.addEventListener("keydown", release);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchstart", release);
      window.removeEventListener("keydown", release);
    };
  }, []);

  const pick = useCallback((id: AiSettingsSectionId) => {
    picked.current = id;
    setActive(id);
  }, []);

  return [active, pick] as const;
};

/** Jump links to every section, highlighting the one in view. */
const SectionNav: FC = () => {
  const [active, pick] = useActiveSection();
  const navRef = useRef<HTMLElement>(null);

  /** Keeps the active entry visible when the nav is a scrolling row. */
  useEffect(() => {
    const nav = navRef.current;
    const item = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !item || nav.scrollWidth <= nav.clientWidth) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    nav.scrollTo({
      left: item.offsetLeft - (nav.clientWidth - item.offsetWidth) / 2,
      behavior: reduce ? "auto" : "smooth",
    });
  }, [active]);

  return (
    <nav ref={navRef} aria-label="Settings sections" className={SECTION_NAV_CLASS}>
      {AI_SETTINGS_SECTIONS.map((section) => (
        <a
          key={section.id}
          href={`#${section.id}`}
          onClick={() => pick(section.id)}
          aria-current={active === section.id ? "true" : undefined}
          className={SECTION_NAV_ITEM_CLASS}
        >
          {section.label}
        </a>
      ))}
    </nav>
  );
};
