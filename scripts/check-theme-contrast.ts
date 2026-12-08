/**
 * Verifies WCAG 2.2 AA contrast for every theme set defined in
 * src/app/globals.css. Run with `bun scripts/check-theme-contrast.ts`;
 * exits with code 1 when any pair falls below its minimum.
 * Pass `--table` to print the markdown contrast table used in DESIGN.md.
 */
import { readFileSync } from "node:fs";

type Tokens = Record<string, string>;

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  ""
);

const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
  selector: selector.trim().replace(/\s+/g, " "),
  tokens: Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*([\d.]+ [\d.]+% [\d.]+%)\s*;/g)].map(([, k, v]) => [k, v])
  ) as Tokens,
}));

const block = (selector: string) => {
  const found = blocks.find((b) => b.selector === selector);
  if (!found) throw new Error(`Missing CSS block: ${selector}`);
  return found.tokens;
};

const lightBase = block(":root, .light");
const darkBase = block(".dark");

const sets: { scheme: "light" | "dark"; id: string; tokens: Tokens }[] = [
  { scheme: "light", id: "paper", tokens: lightBase },
  { scheme: "dark", id: "graphite", tokens: darkBase },
];
for (const b of blocks) {
  const light = b.selector.match(/^\[data-palette-light="([\w-]+)"\]:not\(\.dark\)$/);
  const dark = b.selector.match(/^\.dark\[data-palette-dark="([\w-]+)"\]$/);
  if (light) sets.push({ scheme: "light", id: light[1], tokens: { ...lightBase, ...b.tokens } });
  if (dark) sets.push({ scheme: "dark", id: dark[1], tokens: { ...darkBase, ...b.tokens } });
}

/** HSL triplet to relative luminance (WCAG 2.x formula). */
const luminance = (triplet: string) => {
  const [h, s, l] = triplet.split(" ").map((p) => parseFloat(p));
  const sat = s / 100;
  const lig = l / 100;
  const a = sat * Math.min(lig, 1 - lig);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = lig - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
};

const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** [foreground token, background token, minimum ratio, label] */
const PAIRS: [string, string, number, string][] = [
  ["foreground", "background", 4.5, "Body text"],
  ["foreground", "card", 4.5, "Text on card"],
  ["foreground", "surface-raised", 4.5, "Text on raised"],
  ["foreground", "surface-sunken", 4.5, "Text on sidebar"],
  ["foreground", "bubble-user", 4.5, "User bubble"],
  ["foreground", "code-bg", 4.5, "Code"],
  ["muted-foreground", "background", 4.5, "Muted text"],
  ["muted-foreground", "card", 4.5, "Muted on card"],
  ["muted-foreground", "muted", 4.5, "Muted on muted"],
  ["muted-foreground", "surface-sunken", 4.5, "Muted on sidebar"],
  ["brand-foreground", "brand", 4.5, "Brand button"],
  ["brand", "background", 4.5, "Brand text/link"],
  ["brand", "surface-sunken", 3, "Focus ring on sidebar"],
  ["input", "background", 3, "Input border"],
  ["destructive", "background", 4.5, "Destructive text"],
  ["destructive-foreground", "destructive", 4.5, "Destructive button"],
  ["success", "background", 4.5, "Success text"],
  ["warning", "background", 4.5, "Warning text"],
];

const failures: string[] = [];
const rows = PAIRS.map(([fg, bg, min, label]) => {
  const cells = sets.map(({ scheme, id, tokens }) => {
    const value = ratio(tokens[fg], tokens[bg]);
    if (value < min) failures.push(`${scheme}/${id}: ${label} ${fg} on ${bg} = ${value.toFixed(2)} < ${min}`);
    return value.toFixed(1);
  });
  return `| ${label} | ${min} | ${cells.join(" | ")} |`;
});

if (process.argv.includes("--table")) {
  console.log(`| Pair | Min | ${sets.map((s) => s.id).join(" | ")} |`);
  console.log(`| --- | --- | ${sets.map(() => "---").join(" | ")} |`);
  console.log(rows.join("\n"));
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`All ${sets.length} theme sets pass ${PAIRS.length} AA contrast checks.`);
