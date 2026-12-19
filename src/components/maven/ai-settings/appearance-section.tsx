"use client";

import { FC } from "react";
import { ThemeMenu } from "@/components/maven/theme-menu";
import { SettingsRow, SettingsSection } from "./settings-section";

/**
 * Color mode and theme sets. They apply right away and live in this
 * browser, so the section has no save step.
 */
export const AppearanceSection: FC = () => (
  <SettingsSection
    id="appearance"
    title="Appearance"
    description="Applies right away and is saved in this browser, not with your account."
  >
    <SettingsRow
      label="Theme"
      hint="Pick light, dark or follow the system, then a theme set for each mode."
    >
      <ThemeMenu className="@2xl:max-w-sm" />
    </SettingsRow>
  </SettingsSection>
);
