/**
 * Prints the overview report to `docs/overview/market-maven-overview.pdf`:
 *
 *   bun run overview [version]
 *
 * The text is in `pages/*.html`, one `<section class="page">` per sheet, in
 * file order. `version` is a folder under `screenshot/` (default: the one the
 * report was written with). A picture names its screenshot and the part to
 * show, in source pixels, plus optional numbered markers on it:
 *
 *   <img data-shot="desktop/chat/empty" data-crop="x y width height" data-marks="x y, x y" alt="">
 *
 * Fails when a page overflows, a picture is missing or a screenshot has no
 * line in the picture index.
 */
import { chromium } from "@playwright/test";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const PAGES = path.join(import.meta.dirname, "pages");
const VERSION = process.argv[2] ?? "d47fcde";
const OUTPUT = path.join(import.meta.dirname, "market-maven-overview.pdf");
const ORIGIN = "http://report.local";

const shots = (await readdir(path.join(ROOT, "screenshot", VERSION), { recursive: true }))
  .map((name) => name.replaceAll("\\", "/"))
  .filter((name) => name.endsWith(".png"))
  .map((name) => name.slice(0, -".png".length));
if (!shots.length) throw new Error(`No screenshots in screenshot/${VERSION}. Run: bun run screenshots`);

const parts = (await readdir(PAGES)).filter((name) => name.endsWith(".html")).sort();
const body = (await Promise.all(parts.map((name) => readFile(path.join(PAGES, name), "utf8")))).join("\n");
const html = (await readFile(path.join(import.meta.dirname, "report.html"), "utf8")).replace("<!--pages-->", () => body);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route(`${ORIGIN}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    return pathname === "/docs/overview/report.html"
      ? route.fulfill({ contentType: "text/html; charset=utf-8", body: html })
      : route.fulfill({ path: path.join(ROOT, decodeURIComponent(pathname)) });
  });
  await page.goto(`${ORIGIN}/docs/overview/report.html`);

  const { errors, loose, count } = await page.evaluate(
    async ({ shots, version }) => {
      const errors: string[] = [];

      for (const el of document.querySelectorAll("[data-count]")) {
        el.textContent = String(shots.filter((name) => name.startsWith(el.getAttribute("data-count")!)).length);
      }
      for (const el of document.querySelectorAll("[data-version]")) el.textContent = version;

      /** Every screenshot needs a line in the index; a trailing `*` covers a numbered series. */
      const indexed = [...document.querySelectorAll("[data-index] code")].map((el) => el.textContent!.trim());
      const unlisted = [...new Set(shots.map((shot) => shot.split("/").slice(1).join("/")))].filter(
        (name) => !indexed.some((entry) => (entry.endsWith("*") ? name.startsWith(entry.slice(0, -1)) : entry === name))
      );
      if (unlisted.length) errors.push(`not in the picture index: ${unlisted.join(", ")}`);

      /** Cuts the shown part out of the screenshot, at most as wide as print can use. */
      for (const img of document.querySelectorAll<HTMLImageElement>("img[data-shot]")) {
        const name = img.dataset.shot!;
        const response = await fetch(`/screenshot/${version}/${name}.png`).catch(() => null);
        if (!response?.ok) {
          errors.push(`missing screenshot ${name}`);
          continue;
        }
        const bitmap = await createImageBitmap(await response.blob());
        const [x, y, w, h] = img.dataset.crop?.split(" ").map(Number) ?? [0, 0, bitmap.width, bitmap.height];
        if (x + w > bitmap.width || y + h > bitmap.height) errors.push(`crop outside the picture: ${name}`);
        const canvas = document.createElement("canvas");
        canvas.width = Math.min(w, name.startsWith("mobile/") ? 900 : 1800);
        canvas.height = Math.round((h / w) * canvas.width);
        const context = canvas.getContext("2d")!;
        context.imageSmoothingQuality = "high";
        context.drawImage(bitmap, x, y, w, h, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        img.src = canvas.toDataURL("image/jpeg", 0.92);
        await img.decode();

        if (!img.closest("figure")) continue;
        const frame = document.createElement("div");
        frame.className = "shot";
        img.replaceWith(frame);
        frame.append(img);
        for (const mark of img.dataset.marks?.split(",") ?? []) {
          const [left, top] = mark.trim().split(" ").map(Number);
          if (left < x || left > x + w || top < y || top > y + h) errors.push(`marker ${mark} is outside ${name}`);
          frame.insertAdjacentHTML("beforeend", `<b style="left:${((left - x) / w) * 100}%;top:${((top - y) / h) * 100}%"></b>`);
        }
      }

      /** Numbers run on across the pictures that share one list of explanations. */
      let number = 0;
      for (const el of document.querySelectorAll(".shot b, .keys")) {
        if (el.matches("b")) el.textContent = String(++number);
        else {
          if (el.children.length !== number) errors.push(`${number} markers but ${el.children.length} explanations: ${el.textContent!.trim().slice(0, 40)}`);
          number = 0;
        }
      }
      await document.fonts.ready;

      const pages = [...document.querySelectorAll<HTMLElement>(".page")];
      const pageOf = (el: Element) => pages.indexOf(el.closest<HTMLElement>(".page")!) + 1;

      /** Workflows: the column heads, a dot per step in its column and the line through them, plus the map that lists them all. */
      const lanes = ["user", "browser", "server", "ai", "outside", "data"];
      const map = document.querySelector<HTMLElement>("[data-map]")!;
      map.innerHTML = "<tr><th>Workflow</th><th>Starts with</th><th>Ends with</th><th>Page</th></tr>";
      let group = "";
      for (const run of document.querySelectorAll<HTMLElement>(".run")) {
        const { start, end } = run.dataset;
        const heading = run.querySelector("h3")!;
        heading.id = `w${map.querySelectorAll("tr").length}`;
        const name = heading.textContent!.replace("Workflow: ", "");
        const chapterOf = pages.slice(0, pageOf(run)).reverse().find((sheet) => sheet.querySelector("h2"))!.querySelector("h2")!.textContent!;
        if (chapterOf !== group) map.insertAdjacentHTML("beforeend", `<tr><td colspan="4">${(group = chapterOf)}</td></tr>`);
        map.insertAdjacentHTML("beforeend", `<tr><td><a href="#${heading.id}">${name[0].toUpperCase()}${name.slice(1)}</a></td><td>${start}</td><td>${end}</td><td>${pageOf(run)}</td></tr>`);
        heading.insertAdjacentHTML("afterend", `<p class="ends"><b>Starts with:</b> ${start}. <b>Ends with:</b> ${end}.</p>`);

        const list = run.querySelector("ol")!;
        list.insertAdjacentHTML("beforebegin", `<div class="lanes">${lanes.map((lane) => `<span>${lane === "ai" ? "AI" : lane[0].toUpperCase() + lane.slice(1)}</span>`).join("")}</div>`);
        const laneWidth = run.querySelector(".lanes span")!.getBoundingClientRect().width;
        const points = [...list.children].map((step, index) => {
          const lane = lanes.indexOf((step as HTMLElement).dataset.at!);
          if (lane < 0) errors.push(`unknown column in "${name}", step ${index + 1}`);
          step.insertAdjacentHTML("afterbegin", `<b style="left:${(lane + 0.5) * laneWidth}px">${index + 1}</b>`);
          const dot = step.firstElementChild!.getBoundingClientRect();
          return [(lane + 0.5) * laneWidth, dot.top + dot.height / 2 - list.getBoundingClientRect().top];
        });
        const line = points.map(([x, y], index) => (index ? `V${y}H${x}` : `M${x} ${y}`)).join("");
        list.insertAdjacentHTML("afterbegin", `<svg aria-hidden="true">${lanes.map((_, lane) => `<rect x="${lane * laneWidth}" width="${laneWidth}" height="100%"/>`).join("")}<path d="${line}"/></svg>`);
      }

      /** Page references: <a data-run="name of a workflow"></a>. */
      for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-run]")) {
        const heading = [...document.querySelectorAll(".run h3")].find((h) => h.textContent === `Workflow: ${link.dataset.run}`);
        if (!heading) errors.push(`no workflow called "${link.dataset.run}"`);
        else Object.assign(link, { href: `#${heading.id}`, textContent: `page ${pageOf(heading)}` });
      }

      /** Contents first: its length does not change the page count. */
      const lists = [...document.querySelectorAll<HTMLElement>(".contents")];
      let contents = lists[0];
      document.querySelectorAll<HTMLElement>("h2:not([data-skip]), h3:not([data-skip])").forEach((heading, index) => {
        heading.id = `h${index}`;
        contents = lists.find((list) => heading.tagName === "H2" && heading.textContent!.startsWith(list.dataset.from ?? " ")) ?? contents;
        contents.insertAdjacentHTML(
          "beforeend",
          `<li class="${heading.tagName === "H2" ? "chapter" : ""}"><a href="#${heading.id}"><span>${heading.innerHTML}</span><i></i><b>${pageOf(heading)}</b></a></li>`
        );
      });

      const loose: string[] = [];
      let chapter = "";
      pages.forEach((sheet, index) => {
        const title = `page ${index + 1} (${sheet.querySelector("h2,h3,h4")?.textContent})`;
        if (sheet.scrollHeight > sheet.clientHeight + 1) errors.push(`${title} overflows by ${sheet.scrollHeight - sheet.clientHeight}px`);
        const bottom = Math.max(...[...sheet.children].map((el) => el.getBoundingClientRect().bottom));
        const free = sheet.getBoundingClientRect().bottom - bottom;
        const footer = parseFloat(getComputedStyle(sheet).paddingBottom);
        if (free < footer - 1) errors.push(`${title} runs into the footer by ${Math.round(footer - free)}px`);
        if (free > footer + 230) loose.push(`${title}: ${Math.round((free - footer) / 3.78)}mm free`);
        if (index === 0) return;
        chapter = sheet.querySelector("h2")?.textContent ?? chapter;
        sheet.insertAdjacentHTML("beforeend", `<header><span>Market Maven</span><span>${chapter}</span></header><footer><span>Overview and technical report</span><span>${index + 1}</span></footer>`);
      });
      return { errors, loose, count: pages.length };
    },
    { shots, version: VERSION }
  );
  if (loose.length) console.log(loose.join("\n"));
  if (errors.length) console.error(errors.join("\n"));

  await page.pdf({ path: OUTPUT, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
  console.log(`${path.relative(ROOT, OUTPUT)}: ${count} pages, ${((await stat(OUTPUT)).size / 1e6).toFixed(1)} MB`);
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
