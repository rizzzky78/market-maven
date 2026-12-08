export type ColorScheme = "light" | "dark";

export type Palette = { id: string; label: string; description: string };

/**
 * Theme sets per color scheme. The first entry is the default and lives in the
 * scheme's base block of src/app/globals.css; the others are overrides keyed by
 * data-palette-light / data-palette-dark on <html>.
 */
export const PALETTES = {
  light: [
    { id: "paper", label: "Paper", description: "Neutral" },
    { id: "linen", label: "Linen", description: "Warm sand" },
    { id: "sage", label: "Sage", description: "Soft green" },
    { id: "mist", label: "Mist", description: "Cool blue-gray" },
    { id: "rosewood", label: "Rosewood", description: "Muted rose" },
  ],
  dark: [
    { id: "graphite", label: "Graphite", description: "Neutral" },
    { id: "midnight", label: "Midnight", description: "Deep navy" },
    { id: "forest", label: "Forest", description: "Green-black" },
    { id: "espresso", label: "Espresso", description: "Warm brown" },
    { id: "ink", label: "Ink", description: "Blue-violet" },
  ],
} as const satisfies Record<ColorScheme, readonly Palette[]>;

export type PaletteId<S extends ColorScheme = ColorScheme> = (typeof PALETTES)[S][number]["id"];

export const SCHEMES: readonly ColorScheme[] = ["light", "dark"];

export const paletteStorageKey = (scheme: ColorScheme) => `maven:palette:${scheme}`;
export const paletteAttribute = (scheme: ColorScheme) => `data-palette-${scheme}`;
export const defaultPalette = (scheme: ColorScheme) => PALETTES[scheme][0].id;

export const isPalette = (scheme: ColorScheme, id: string | null): id is PaletteId =>
  id !== null && PALETTES[scheme].some((p) => p.id === id);

/**
 * Inline script for the document head. It runs before first paint, reads the
 * stored sets and writes the attributes, so the page never shows the default
 * set first. Unknown stored values are ignored.
 */
export const PALETTE_INIT_SCRIPT = `(function(){try{var d=document.documentElement,v=${JSON.stringify(
  Object.fromEntries(SCHEMES.map((s) => [s, PALETTES[s].map((p) => p.id)]))
)};["light","dark"].forEach(function(s){var p=localStorage.getItem("maven:palette:"+s);if(p&&v[s].indexOf(p)>-1)d.setAttribute("data-palette-"+s,p)})}catch(e){}})()`;

