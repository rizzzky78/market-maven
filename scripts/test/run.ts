/**
 * Runs the whole test suite and writes one report:
 *
 *   bun run test                          unit, integration and end-to-end
 *   bun run test --module chat            one module (repeat or comma-separate for more)
 *   bun run test --only unit,integration  some suites
 *   bun run test --dev                    end-to-end against `next dev` instead of a build
 *
 * Steps: start the `postgres-test` compose service, reset and seed the test
 * database, run Vitest (`unit`, `integration`), seed again (integration tests
 * change data), run Playwright, then merge every result into
 * test-results/summary.md and test-results/summary.json. Failures in the
 * app are reported, never hidden: the exit code is 1 when anything failed.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { applyTestEnv } from "./env";

const MODULES = [
  "auth",
  "chat",
  "tools",
  "ai-settings",
  "model-picker",
  "feedback",
  "theme",
  "responsive",
  "share",
  "history",
] as const;
const SUITES = ["unit", "integration", "e2e"] as const;

type Suite = (typeof SUITES)[number];
type Status = "passed" | "failed" | "skipped";

type TestResult = {
  suite: Suite;
  module: string;
  title: string;
  status: Status;
  /** `file:line` of the test */
  location: string;
  durationMs: number;
  error?: string;
  trace?: string;
  screenshot?: string;
  video?: string;
  rerun: string;
};

type StepError = { step: string; message: string };

const ROOT = process.cwd();
const RESULTS_DIR = path.join(ROOT, "test-results");
const VITEST_REPORT = (suite: Suite) => path.join(RESULTS_DIR, "vitest", `${suite}.json`);
const PLAYWRIGHT_REPORT = path.join(RESULTS_DIR, "playwright", "results.json");

const relative = (file: string) => path.relative(ROOT, file).split(path.sep).join("/");

/** Arguments, validated against the known modules and suites. */
function readOptions() {
  const { values } = parseArgs({
    args: process.argv.slice(2).filter((arg) => arg !== "--"),
    options: {
      module: { type: "string", multiple: true },
      only: { type: "string", multiple: true },
      dev: { type: "boolean", default: false },
    },
  });
  const list = (input?: string[]) =>
    (input ?? []).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);

  const modules = list(values.module);
  const unknownModule = modules.find((m) => !(MODULES as readonly string[]).includes(m));
  if (unknownModule) {
    throw new Error(`Unknown module "${unknownModule}". Modules: ${MODULES.join(", ")}`);
  }
  const only = list(values.only);
  const unknownSuite = only.find((s) => !(SUITES as readonly string[]).includes(s));
  if (unknownSuite) {
    throw new Error(`Unknown suite "${unknownSuite}". Suites: ${SUITES.join(", ")}`);
  }

  return {
    modules,
    suites: (only.length ? only : [...SUITES]) as Suite[],
    dev: values.dev ?? false,
  };
}

/** Runs a command with inherited output; resolves to its exit code (127 when it cannot start). */
function run(cmd: string[], env: Record<string, string> = {}): Promise<number> {
  console.log(`\n$ ${cmd.join(" ")}`);
  return new Promise((resolve) => {
    const child = spawn(cmd[0], cmd.slice(1), {
      cwd: ROOT,
      env: { ...process.env, ...env },
      stdio: "inherit",
    });
    child.on("error", (error) => {
      console.error(error.message);
      resolve(127);
    });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}

const bunx = (...args: string[]) => [process.execPath, "x", ...args];

/** Starts the test database and loads the schema and seed data. */
async function prepareDatabase(errors: StepError[]): Promise<boolean> {
  if (spawnSync("docker", ["--version"]).status !== 0) {
    errors.push({
      step: "database",
      message: "Docker is not installed or not on PATH; integration and end-to-end suites need the postgres-test service.",
    });
    return false;
  }
  const steps: [string, string[]][] = [
    ["start postgres-test", ["docker", "compose", "--profile", "test", "up", "-d", "--wait", "postgres-test"]],
    ["reset test database", bunx("prisma", "migrate", "reset", "--force")],
    ["seed test database", bunx("prisma", "db", "seed")],
  ];
  for (const [step, cmd] of steps) {
    const code = await run(cmd);
    if (code !== 0) {
      errors.push({ step, message: `\`${cmd.join(" ")}\` exited with code ${code}` });
      return false;
    }
  }
  return true;
}

/** Module tag (`@chat`) found in a title, or `general`. */
const moduleOf = (...titles: string[]) => {
  for (const title of titles) {
    const match = title.match(/@([a-z][a-z-]*)/);
    if (match) return match[1];
  }
  return "general";
};

/** Terminal colour codes Vitest leaves in failure messages. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");

const firstLine = (message?: string) =>
  message?.replace(ANSI, "").split("\n").find((l) => l.trim())?.trim();

const quote = (value: string) => `"${value.replace(/(["\\$`])/g, "\\$1")}"`;

type VitestReport = {
  testResults: {
    name: string;
    message?: string;
    status: string;
    assertionResults: {
      ancestorTitles: string[];
      title: string;
      fullName: string;
      status: string;
      duration?: number | null;
      failureMessages: string[];
      location?: { line: number; column: number } | null;
    }[];
  }[];
};

async function runVitest(suite: "unit" | "integration", modules: string[], errors: StepError[]) {
  const report = VITEST_REPORT(suite);
  const cmd = bunx(
    "vitest",
    "run",
    "--project",
    suite,
    "--reporter=default",
    "--reporter=json",
    `--outputFile.json=${relative(report)}`,
    ...(modules.length ? ["-t", modules.map((m) => `@${m}`).join("|")] : [])
  );
  const code = await run(cmd);
  if (!existsSync(report)) {
    errors.push({ step: `vitest ${suite}`, message: `No report written (exit code ${code})` });
  }
}

async function readVitest(suite: "unit" | "integration", errors: StepError[]): Promise<TestResult[]> {
  const file = VITEST_REPORT(suite);
  if (!existsSync(file)) return [];
  const report = JSON.parse(await readFile(file, "utf8")) as VitestReport;

  return report.testResults.flatMap((fileResult) => {
    const testFile = relative(fileResult.name);
    /** A file that failed to load has no assertions, only a message. */
    if (fileResult.assertionResults.length === 0 && fileResult.status === "failed") {
      errors.push({ step: `vitest ${suite} ${testFile}`, message: firstLine(fileResult.message) ?? "File failed to load" });
    }
    return fileResult.assertionResults.map((test): TestResult => {
      const status: Status =
        test.status === "passed" ? "passed" : test.status === "failed" ? "failed" : "skipped";
      return {
        suite,
        module: moduleOf(...test.ancestorTitles, test.title),
        title: test.fullName,
        status,
        location: `${testFile}:${test.location?.line ?? 1}`,
        durationMs: Math.round(test.duration ?? 0),
        error: status === "failed" ? test.failureMessages.join("\n") : undefined,
        rerun: `bun x vitest run --project ${suite} ${testFile} -t ${quote(test.title)}`,
      };
    });
  });
}

type PlaywrightSpec = {
  title: string;
  file: string;
  line: number;
  tags: string[];
  tests: {
    projectName: string;
    status: "expected" | "unexpected" | "flaky" | "skipped";
    results: {
      status: string;
      duration: number;
      error?: { message?: string; stack?: string };
      errors?: { message?: string }[];
      attachments: { name: string; path?: string; contentType: string }[];
    }[];
  }[];
};
type PlaywrightSuite = { title: string; specs: PlaywrightSpec[]; suites?: PlaywrightSuite[] };
type PlaywrightReport = { suites: PlaywrightSuite[]; errors?: { message?: string }[] };

async function runPlaywright(modules: string[], dev: boolean, errors: StepError[]) {
  const cmd = bunx(
    "playwright",
    "test",
    ...(modules.length ? ["--grep", modules.map((m) => `@${m}`).join("|")] : [])
  );
  const code = await run(cmd, dev ? { E2E_DEV_SERVER: "1" } : {});
  if (!existsSync(PLAYWRIGHT_REPORT)) {
    errors.push({ step: "playwright", message: `No report written (exit code ${code})` });
  }
}

async function readPlaywright(errors: StepError[]): Promise<TestResult[]> {
  if (!existsSync(PLAYWRIGHT_REPORT)) return [];
  const report = JSON.parse(await readFile(PLAYWRIGHT_REPORT, "utf8")) as PlaywrightReport;
  for (const error of report.errors ?? []) {
    errors.push({ step: "playwright", message: firstLine(error.message) ?? "Unknown error" });
  }

  const results: TestResult[] = [];
  const walk = (suite: PlaywrightSuite, titles: string[]) => {
    for (const spec of suite.specs) {
      const file = `tests/e2e/${spec.file}`;
      for (const test of spec.tests) {
        const last = test.results.at(-1);
        const attachment = (name: string) => {
          const found = last?.attachments.find((a) => a.name === name && a.path);
          return found?.path ? relative(found.path) : undefined;
        };
        const failed = test.status === "unexpected" || test.status === "flaky";
        results.push({
          suite: "e2e",
          module: moduleOf(...spec.tags.map((t) => (t.startsWith("@") ? t : `@${t}`))),
          title: `${[...titles, spec.title].filter(Boolean).join(" > ")} [${test.projectName}]`,
          status: test.status === "skipped" ? "skipped" : failed ? "failed" : "passed",
          location: `${file}:${spec.line}`,
          durationMs: test.results.reduce((sum, r) => sum + r.duration, 0),
          error: failed
            ? (last?.error?.message ?? last?.errors?.map((e) => e.message).join("\n"))
            : undefined,
          trace: failed ? attachment("trace") : undefined,
          screenshot: failed ? attachment("screenshot") : undefined,
          video: failed ? attachment("video") : undefined,
          rerun: `bun x playwright test ${file}:${spec.line} --project ${test.projectName}`,
        });
      }
    }
    for (const child of suite.suites ?? []) walk(child, [...titles, child.title]);
  };
  for (const suite of report.suites) walk(suite, []);
  return results;
}

function tally(results: TestResult[]) {
  const count = (status: Status) => results.filter((r) => r.status === status).length;
  return { total: results.length, passed: count("passed"), failed: count("failed"), skipped: count("skipped") };
}

function renderMarkdown(
  results: TestResult[],
  errors: StepError[],
  meta: { startedAt: Date; durationMs: number; suites: Suite[]; modules: string[]; dev: boolean }
) {
  const totals = tally(results);
  const ok = totals.failed === 0 && errors.length === 0;
  const modules = [...new Set(results.map((r) => r.module))].sort();
  const lines = [
    "# Test summary",
    "",
    `Result: ${ok ? "PASSED" : "FAILED"}`,
    `Started: ${meta.startedAt.toISOString()} (${Math.round(meta.durationMs / 1000)}s)`,
    `Suites: ${meta.suites.join(", ")}${meta.modules.length ? ` | Modules: ${meta.modules.join(", ")}` : ""}${meta.dev ? " | E2E server: next dev" : ""}`,
    "",
    "## Totals",
    "",
    "| Suite | Total | Passed | Failed | Skipped |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...meta.suites.map((suite) => {
      const t = tally(results.filter((r) => r.suite === suite));
      return `| ${suite} | ${t.total} | ${t.passed} | ${t.failed} | ${t.skipped} |`;
    }),
    `| all | ${totals.total} | ${totals.passed} | ${totals.failed} | ${totals.skipped} |`,
    "",
    "## Modules",
    "",
    "| Module | Unit | Integration | E2E | Failed |",
    "| --- | --- | --- | --- | ---: |",
    ...modules.map((module) => {
      const of = (suite: Suite) => {
        const t = tally(results.filter((r) => r.module === module && r.suite === suite));
        return t.total ? `${t.passed}/${t.total}` : "-";
      };
      const failed = results.filter((r) => r.module === module && r.status === "failed").length;
      return `| ${module} | ${of("unit")} | ${of("integration")} | ${of("e2e")} | ${failed} |`;
    }),
  ];

  if (errors.length) {
    lines.push("", "## Run errors", "", "Steps that could not run; their tests are missing from the totals.", "");
    for (const error of errors) lines.push(`- ${error.step}: ${error.message}`);
  }

  const failures = results.filter((r) => r.status === "failed");
  if (failures.length) {
    lines.push("", "## Failures");
    for (const module of modules) {
      const ofModule = failures.filter((f) => f.module === module);
      if (!ofModule.length) continue;
      lines.push("", `### ${module}`);
      for (const f of ofModule) {
        lines.push(
          "",
          `#### [${f.suite}] ${f.title}`,
          "",
          `- Error: ${firstLine(f.error) ?? "(no message)"}`,
          `- Location: ${f.location}`,
          ...(f.trace ? [`- Trace: ${f.trace} (open with \`bun x playwright show-trace ${f.trace}\`)`] : []),
          ...(f.screenshot ? [`- Screenshot: ${f.screenshot}`] : []),
          ...(f.video ? [`- Video: ${f.video}`] : []),
          `- Rerun: \`${f.rerun}\``
        );
      }
    }
  }

  if (results.some((r) => r.suite === "e2e")) {
    lines.push("", "HTML report: `bun x playwright show-report`");
  }
  return `${lines.join("\n")}\n`;
}

async function main() {
  const startedAt = new Date();
  const options = readOptions();
  applyTestEnv();

  await rm(path.join(RESULTS_DIR, "vitest"), { recursive: true, force: true });
  await rm(PLAYWRIGHT_REPORT, { force: true });
  await mkdir(RESULTS_DIR, { recursive: true });

  const errors: StepError[] = [];
  const wants = (suite: Suite) => options.suites.includes(suite);
  const needsDatabase = wants("integration") || wants("e2e");
  const databaseReady = needsDatabase ? await prepareDatabase(errors) : false;

  if (wants("unit")) await runVitest("unit", options.modules, errors);
  if (wants("integration") && databaseReady) await runVitest("integration", options.modules, errors);
  if (wants("e2e") && databaseReady) {
    /** Integration tests change seeded data; the specs start from a fresh seed. */
    const seeded = !wants("integration") || (await run(bunx("prisma", "db", "seed"))) === 0;
    if (seeded) await runPlaywright(options.modules, options.dev, errors);
    else errors.push({ step: "seed before e2e", message: "`prisma db seed` failed" });
  }

  /** Tests outside the chosen modules come back as skipped; they were never asked for. */
  const inScope = (r: TestResult) => !options.modules.length || options.modules.includes(r.module);
  const results = [
    ...(wants("unit") ? await readVitest("unit", errors) : []),
    ...(wants("integration") ? await readVitest("integration", errors) : []),
    ...(wants("e2e") ? await readPlaywright(errors) : []),
  ].filter(inScope);

  const meta = { startedAt, durationMs: Date.now() - startedAt.getTime(), ...options };
  const totals = tally(results);
  await writeFile(
    path.join(RESULTS_DIR, "summary.json"),
    JSON.stringify({ ...meta, startedAt: startedAt.toISOString(), totals, errors, results }, null, 2)
  );
  await writeFile(path.join(RESULTS_DIR, "summary.md"), renderMarkdown(results, errors, meta));

  console.log(
    `\n${totals.passed} passed, ${totals.failed} failed, ${totals.skipped} skipped${errors.length ? `, ${errors.length} run errors` : ""}`
  );
  console.log(`Summary: ${relative(path.join(RESULTS_DIR, "summary.md"))}`);
  process.exit(totals.failed === 0 && errors.length === 0 ? 0 : 1);
}

await main();
