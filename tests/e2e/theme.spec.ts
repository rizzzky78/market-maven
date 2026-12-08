import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fixtures";
import { SEED_IDS } from "../mocks/fixtures/catalog";
import {
  PALETTES,
  paletteAttribute,
  paletteStorageKey,
  SCHEMES,
  type ColorScheme,
} from "@/lib/theme/palette";

/** A chat with both message kinds, so the contrast check covers real content. */
const CHAT_URL = `/chat/c/${SEED_IDS.historyChatId}`;

/** Picks a color mode and theme set through the sidebar account menu. */
async function pickTheme(page: Page, scheme: ColorScheme, id: string) {
  await page.getByTestId("user-profile").click();
  await page.getByTestId("appearance-menu").click();
  await page.getByTestId(`theme-mode-${scheme}`).click();
  await page.getByTestId(`theme-set-${id}`).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
}

const htmlState = (page: Page, scheme: ColorScheme) =>
  page.evaluate(
    (attribute) => ({
      classes: [...document.documentElement.classList],
      palette: document.documentElement.getAttribute(attribute),
      background: getComputedStyle(document.body).backgroundColor,
    }),
    paletteAttribute(scheme)
  );

test.describe("theme sets", { tag: "@theme" }, () => {
  for (const scheme of SCHEMES) {
    test(`renders and keeps every ${scheme} set, with AA contrast`, async ({ page }) => {
      /** Five sets, each picked, reloaded and scanned by axe. */
      test.setTimeout(180_000);
      await page.goto(CHAT_URL);
      await expect(page.getByTestId("assistant-message")).toBeVisible();
      const backgrounds = new Set<string>();

      for (const { id } of PALETTES[scheme]) {
        await pickTheme(page, scheme, id);
        const picked = await htmlState(page, scheme);
        expect.soft(picked.classes, `${id}: scheme class`).toContain(scheme);
        expect.soft(picked.palette, `${id}: set attribute`).toBe(id);

        await page.reload();
        await expect(page.getByTestId("assistant-message")).toBeVisible();
        const reloaded = await htmlState(page, scheme);
        expect.soft(reloaded.classes, `${id}: scheme after reload`).toContain(scheme);
        expect.soft(reloaded.palette, `${id}: set after reload`).toBe(id);
        backgrounds.add(reloaded.background);

        const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
        expect
          .soft(
            violations.flatMap((v) => v.nodes.map((n) => `${n.target.join(" ")}: ${n.failureSummary}`)),
            `${scheme}/${id}: color-contrast violations`
          )
          .toEqual([]);
      }

      /** Each set paints its own background. */
      expect(backgrounds.size).toBe(PALETTES[scheme].length);
    });
  }

  test("applies the stored scheme and set before the app hydrates", async ({ page }) => {
    const scheme: ColorScheme = "dark";
    const id = PALETTES.dark[2].id;
    await page.addInitScript(
      ([key, value]) => {
        localStorage.setItem("theme", "dark");
        localStorage.setItem(key, value);
      },
      [paletteStorageKey(scheme), id]
    );
    /** Without the app's JavaScript nothing hydrates: only the inline head scripts can set these. */
    await page.route("**/_next/static/chunks/**", (route) => route.abort());

    await page.goto(CHAT_URL);
    const html = page.locator("html");
    await expect(html).toHaveAttribute(paletteAttribute(scheme), id);
    await expect(html).toHaveClass(/(^|\s)dark(\s|$)/);
  });

  test("ignores an unknown stored set", async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, "not-a-set"), paletteStorageKey("light"));
    await page.goto(CHAT_URL);
    await expect(page.locator("html")).not.toHaveAttribute(paletteAttribute("light"), "not-a-set");
  });
});
