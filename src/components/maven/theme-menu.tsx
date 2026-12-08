"use client";

import { FC, KeyboardEvent, useEffect, useState } from "react";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { type ColorScheme, PALETTES, type PaletteId } from "@/lib/theme/palette";
import { setPalette, usePalette } from "@/lib/theme/use-palette";
import { cn } from "@/lib/utils";

const MODES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

const SCHEME_LABEL: Record<ColorScheme, string> = {
  light: "Light theme",
  dark: "Dark theme",
};

/**
 * Keeps arrow keys, Tab and typeahead inside the radio groups when the menu is
 * rendered in a Radix dropdown, whose content would otherwise move focus to
 * the next menu item. Escape still bubbles so the dropdown can close.
 */
const containKeys = (event: KeyboardEvent) => {
  if (event.key !== "Escape") event.stopPropagation();
};

/**
 * Appearance controls: the light/dark/system scheme (next-themes) and the
 * theme set of each scheme (stored in this browser). Used in the sidebar
 * account menu, AI settings and the shared page footer.
 */
export const ThemeMenu: FC<{ className?: string }> = ({ className }) => {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const activeScheme: ColorScheme = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const schemes: ColorScheme[] =
    activeScheme === "dark" ? ["dark", "light"] : ["light", "dark"];

  return (
    <div
      className={cn("flex w-full min-w-60 flex-col gap-4", className)}
      onKeyDown={containKeys}
      data-testid="theme-menu"
    >
      <RadioGroupPrimitive.Root
        aria-label="Color mode"
        value={mounted ? theme : undefined}
        onValueChange={setTheme}
        className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
      >
        {MODES.map(({ value, label, icon: Icon }) => (
          <RadioGroupPrimitive.Item
            key={value}
            value={value}
            className="flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm"
            data-testid={`theme-mode-${value}`}
          >
            <Icon className="size-3.5" aria-hidden />
            {label}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>

      {schemes.map((scheme) => (
        <PaletteGroup key={scheme} scheme={scheme} active={scheme === activeScheme} />
      ))}
    </div>
  );
};

const PaletteGroup: FC<{ scheme: ColorScheme; active: boolean }> = ({ scheme, active }) => {
  const value = usePalette(scheme);
  const selected = PALETTES[scheme].find((p) => p.id === value) ?? PALETTES[scheme][0];
  const labelId = `theme-sets-${scheme}`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span id={labelId} className={cn("font-medium", !active && "text-muted-foreground")}>
          {SCHEME_LABEL[scheme]}
        </span>
        <span className="truncate text-muted-foreground">
          {selected.label}, {selected.description.toLowerCase()}
        </span>
      </div>
      <RadioGroupPrimitive.Root
        aria-labelledby={labelId}
        value={value}
        onValueChange={(id) => setPalette(scheme, id as PaletteId)}
        orientation="horizontal"
        className="grid grid-cols-5 gap-2"
      >
        {PALETTES[scheme].map((palette) => (
          <RadioGroupPrimitive.Item
            key={palette.id}
            value={palette.id}
            aria-label={`${palette.label}, ${palette.description}`}
            title={palette.label}
            className="rounded-lg outline-none ring-offset-2 ring-offset-popover transition-shadow focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:ring-2 data-[state=checked]:ring-foreground"
            data-testid={`theme-set-${palette.id}`}
          >
            {/**
              The swatch carries the scheme class and set attribute itself, so
              globals.css resolves that set's tokens inside it.
            */}
            <span
              className={cn(
                scheme,
                "flex aspect-square w-full flex-col justify-end gap-1 rounded-lg border bg-background p-1.5"
              )}
              {...{ [`data-palette-${scheme}`]: palette.id }}
              aria-hidden
            >
              <span className="h-1 w-3/4 rounded-full bg-foreground" />
              <span className="h-1.5 w-1/2 rounded-full bg-brand" />
            </span>
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  );
};
