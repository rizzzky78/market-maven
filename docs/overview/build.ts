/**
 * Prints the overview report to `docs/overview/market-maven-overview.pdf`:
 *
 *   bun run overview [version]
 *
 * `version` is a folder under `screenshot/` (default: the one the report was
 * written with). Pictures are named in the page as `data-shot="desktop/chat/empty"`
 * with an optional `data-crop="x y width height"` in source pixels, and are
 * embedded as JPEG so the file stays small. Fails when a page overflows.
 */
import { chromium } from "@playwright/test";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const VERSION = process.argv[2] ?? "d47fcde";
const OUTPUT = path.join(import.meta.dirname, "market-maven-overview.pdf");
const ORIGIN = "http://report.local";

const shots = (await readdir(path.join(ROOT, "screenshot", VERSION), { recursive: true }))
  .map((name) => name.replaceAll("\\", "/"))
  .filter((name) => name.endsWith(".png"))
  .map((name) => name.slice(0, -".png".length))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
if (!shots.length) throw new Error(`No screenshots in screenshot/${VERSION}. Run: bun run screenshots`);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route(`${ORIGIN}/**`, (route) =>
    route.fulfill({ path: path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname)) })
  );
  await page.goto(`${ORIGIN}/docs/overview/report.html`);

  const problems = await page.evaluate(
    async ({ shots, version }) => {
      const errors: string[] = [];

      /** Gallery pages: every screenshot of the set, grouped by viewport and area. */
      const gallery = document.querySelector<HTMLElement>("#gallery")!;
      const perPage = { desktop: 18, mobile: 24 };
      const title = `<h2 id="screenshots">Appendix B. All screenshots</h2><p>Every picture of version ${version}, with its file name. The originals in the repository have the full resolution.</p>`;
      for (const viewport of ["desktop", "mobile"] as const) {
        const list = shots.filter((name) => name.startsWith(`${viewport}/`));
        /** The title takes the room of one row on the first page. */
        for (let i = 0, size = 0; i < list.length; i += size) {
          size = viewport === "desktop" && i === 0 ? 15 : perPage[viewport];
          const sheet = document.createElement("section");
          sheet.className = "page";
          const heading = i === 0 ? (viewport === "desktop" ? "Desktop, 2560 by 1440" : "iPhone 15, 393 by 852") : "";
          sheet.innerHTML = `${viewport === "desktop" && i === 0 ? title : ""}${heading ? `<h3>${heading}</h3>` : ""}<div class="sheet ${viewport}">${list
            .slice(i, i + size)
            .map((name) => `<figure><img data-shot="${name}" data-width="${viewport === "desktop" ? 620 : 300}" alt=""><figcaption>${name.split("/").slice(1).join("/")}</figcaption></figure>`)
            .join("")}</div>`;
          gallery.before(sheet);
        }
      }
      gallery.remove();
      for (const el of document.querySelectorAll("[data-count]")) {
        el.textContent = String(shots.filter((name) => name.startsWith(el.getAttribute("data-count")!)).length);
      }
      for (const el of document.querySelectorAll("[data-version]")) el.textContent = version;

      /** Crops and scales in the page: twice the printed size is sharp enough. */
      for (const img of document.querySelectorAll<HTMLImageElement>("img[data-shot]")) {
        const response = await fetch(`/screenshot/${version}/${img.dataset.shot}.png`).catch(() => null);
        if (!response?.ok) {
          errors.push(`missing screenshot ${img.dataset.shot}`);
          continue;
        }
        const bitmap = await createImageBitmap(await response.blob());
        const [x, y, w, h] = img.dataset.crop?.split(" ").map(Number) ?? [0, 0, bitmap.width, bitmap.height];
        const width = Math.min(w, Number(img.dataset.width ?? 1500));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = Math.round((h / w) * width);
        const context = canvas.getContext("2d")!;
        context.imageSmoothingQuality = "high";
        context.drawImage(bitmap, x, y, w, h, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        img.src = canvas.toDataURL("image/jpeg", 0.86);
        await img.decode();
      }
      await document.fonts.ready;

      /** Page numbers, running footers and the contents list. */
      const pages = [...document.querySelectorAll<HTMLElement>(".page")];
      pages.forEach((sheet, index) => {
        if (sheet.scrollHeight > sheet.clientHeight + 1) {
          errors.push(`page ${index + 1} overflows by ${sheet.scrollHeight - sheet.clientHeight}px: ${sheet.querySelector("h2,h3")?.textContent}`);
        }
        if (index > 0) {
          const footer = document.createElement("footer");
          footer.innerHTML = `<span>Market Maven overview report</span><span>${index + 1}</span>`;
          sheet.append(footer);
        }
      });
      const contents = document.querySelector("#contents")!;
      for (const heading of document.querySelectorAll<HTMLElement>("h2[id]")) {
        const number = pages.indexOf(heading.closest<HTMLElement>(".page")!) + 1;
        contents.insertAdjacentHTML("beforeend", `<li><a href="#${heading.id}"><span>${heading.textContent}</span><i></i><b>${number}</b></a></li>`);
      }
      return errors;
    },
    { shots, version: VERSION }
  );
  if (problems.length) console.error(problems.join("\n"));

  await page.pdf({ path: OUTPUT, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
  console.log(`${path.relative(ROOT, OUTPUT)} (${((await stat(OUTPUT)).size / 1e6).toFixed(1)} MB)`);
  if (problems.length) process.exitCode = 1;
} finally {
  await browser.close();
}
