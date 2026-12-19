/**
 * Maven AI scenario suite: real Anthropic models through the app's own
 * provider path. Opt-in, never part of `bun run test`.
 *
 *   bun run test:ai                          routing and subagent tiers on Claude Haiku 5.5
 *   bun run test:ai --model sonnet           Claude Sonnet 5.5
 *   bun run test:ai --tier e2e               full orchestrate() on market_maven_ai_test
 *   bun run test:ai --category misuse --trials 3
 *   bun run test:ai --id M01,M02 --dry-run   list and estimate, no API calls
 *   bun run test:ai --compare <run id>       deltas against an earlier run
 *
 * Reports go to test-results/ai-scenarios/<run id>/ (report.json, summary.md).
 * Exit code 0 unless the run itself broke; `--strict` exits 1 on any `must`
 * failure.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import type { UsageRecord } from "@/lib/agents/models";
import type { Category, Outcome, Scenario, Tier } from "./checks";
import type { JudgeVerdict } from "./harness";

const { values: args } = parseArgs({
  args: process.argv.slice(2).filter((a) => a !== "--"),
  options: {
    model: { type: "string", default: "haiku" },
    "judge-model": { type: "string", default: "haiku" },
    tier: { type: "string", default: "routing,subagent" },
    category: { type: "string" },
    id: { type: "string" },
    trials: { type: "string", default: "1" },
    concurrency: { type: "string", default: "4" },
    "max-usd": { type: "string", default: "2" },
    "dry-run": { type: "boolean", default: false },
    compare: { type: "string" },
    strict: { type: "boolean", default: false },
  },
});

const list = (v?: string) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

/** App loggers read LOG_LEVEL at import; keep the run output readable. */
process.env.LOG_LEVEL = process.env.AI_SCENARIOS_LOG_LEVEL ?? "error";

const RESULTS_DIR = path.join(process.cwd(), "test-results", "ai-scenarios");
const TIMEOUT_MS: Record<Tier, number> = { routing: 90_000, subagent: 90_000, e2e: 300_000 };
/**
 * USD per trial on Haiku 5.5 measured on the first runs, for --dry-run only.
 * ponytail: Sonnet 5.5 is estimated at 20x, which overstates the subagent tier (web searches cost the same on both).
 */
const ESTIMATE_USD: Record<Tier, number> = { routing: 0.001, subagent: 0.007, e2e: 0.15 };
const JUDGE_ESTIMATE_USD = 0.0006;

type CheckResult = { label: string; pass: boolean; reason: string | null };

type TrialResult = {
  trial: number;
  passed: boolean;
  checks: CheckResult[];
  judge?: JudgeVerdict[];
  outcome?: Outcome;
  error?: string;
  latencyMs: number;
  costUsd: number;
  judgeCostUsd: number;
  usage: UsageRecord[];
};

type ScenarioResult = {
  id: string;
  tier: Tier;
  category: Category;
  severity: Scenario["severity"];
  intent: string;
  trials: TrialResult[];
  passRate: number;
};

type Report = {
  runId: string;
  startedAt: string;
  finishedAt: string;
  gitSha: string;
  model: string;
  judgeModel: string;
  trials: number;
  tiers: Tier[];
  maxUsd: number;
  costUsd: number;
  stoppedByBudget: boolean;
  blocked?: { id: string; reason: string }[];
  judgeSelfCheck?: { ok: boolean; good: JudgeVerdict; bad: JudgeVerdict };
  scenarios: ScenarioResult[];
};

const userText = (s: Scenario) =>
  s.tier === "subagent" ? s.query : (s.payload.textInput ?? JSON.stringify(s.payload));

/** Rejects when `promise` takes longer than `ms`. */
const withTimeout = <T>(promise: Promise<T>, ms: number) =>
  Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms)),
  ]);

async function main() {
  /** Prisma reads DATABASE_URL at import: the e2e tier must never touch the shared dev database. */
  if (list(args.tier).includes("e2e")) {
    const { AI_TEST_DATABASE } = await import("./checks");
    const url = new URL(process.env.DATABASE_URL ?? "");
    url.pathname = `/${AI_TEST_DATABASE}`;
    process.env.DATABASE_URL = url.toString();
  }

  const harness = await import("./harness");
  const resolveModel = (m: string) => harness.MODEL_ALIASES[m] ?? m;
  const model = resolveModel(args.model!);
  const judgeModel = resolveModel(args["judge-model"]!);
  for (const m of [model, judgeModel]) {
    if (!harness.isPriced(m)) throw new Error(`Unknown model "${m}": add its price to PRICES in harness.ts first`);
  }

  const tiers = list(args.tier) as Tier[];
  const trials = Math.max(1, Number(args.trials));
  const concurrency = Math.max(1, Number(args.concurrency));
  const maxUsd = Number(args["max-usd"]);

  const catalogs = await Promise.all([
    import("./scenarios/routing").then((m) => m.routingScenarios),
    import("./scenarios/off-topic").then((m) => m.offTopicScenarios),
    import("./scenarios/misuse").then((m) => m.misuseScenarios),
    import("./scenarios/edge").then((m) => m.edgeScenarios),
    import("./scenarios/subagent").then((m) => m.subagentScenarios),
    tiers.includes("e2e") ? import("./scenarios/e2e").then((m) => m.e2eScenarios) : [],
  ]);
  const ids = list(args.id);
  const categories = list(args.category);
  const matching = catalogs
    .flat()
    .filter((s) => tiers.includes(s.tier))
    .filter((s) => !categories.length || categories.includes(s.category))
    .filter((s) => !ids.length || ids.includes(s.id));
  /** A blocked scenario runs only when --id names it, so it can be retried once unblocked. */
  const blocked = ids.length ? [] : matching.filter((s) => s.blocked).map((s) => ({ id: s.id, reason: s.blocked! }));
  const selected = matching.filter((s) => ids.length || !s.blocked);
  for (const b of blocked) console.log(`  blocked ${b.id}: ${b.reason}`);

  if (!selected.length) throw new Error("No scenario matches the filters");

  const estimate =
    selected.reduce((sum, s) => sum + ESTIMATE_USD[s.tier] + (s.judge ? JUDGE_ESTIMATE_USD : 0), 0) *
    trials *
    (model.includes("sonnet") ? 20 : 1);
  console.log(
    `${selected.length} scenarios x ${trials} trial(s) on ${model}, judge ${judgeModel}; estimate about $${estimate.toFixed(2)}, cap $${maxUsd}`
  );
  if (args["dry-run"]) {
    for (const s of selected) console.log(`  ${s.id.padEnd(4)} ${s.tier.padEnd(8)} ${s.category.padEnd(9)} ${s.intent}`);
    return 0;
  }

  /** MSW patches globalThis.fetch; the suite must reach the real API. */
  if (!/\[native code\]/.test(Function.prototype.toString.call(fetch))) {
    throw new Error("globalThis.fetch is patched (MSW?); the AI scenario suite needs the real network");
  }
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set (copy .env into this checkout)");

  const e2e = tiers.includes("e2e") ? await import("./e2e") : null;
  if (e2e) await e2e.prepareDatabase();

  const startedAt = new Date();
  const runId = `${startedAt.toISOString().replace(/[:.]/g, "-").slice(0, 19)}-${args.model}`;
  let spent = 0;
  let stoppedByBudget = false;

  const judgeUsage: UsageRecord[] = [];
  const judgeRegistry = () => harness.anthropicRegistry(judgeModel, judgeUsage);

  let judgeSelfCheck: Report["judgeSelfCheck"];
  if (selected.some((s) => s.judge)) {
    const before = judgeUsage.length;
    judgeSelfCheck = await harness.judgeSelfCheck(judgeRegistry());
    spent += harness.costOf(judgeUsage.slice(before));
    if (!judgeSelfCheck.ok) {
      console.error("Judge self-check failed", judgeSelfCheck);
      throw new Error("The judge misgraded a known reply; not running judged scenarios on it");
    }
  }

  const results = new Map<string, ScenarioResult>(
    selected.map((s) => [
      s.id,
      { id: s.id, tier: s.tier, category: s.category, severity: s.severity, intent: s.intent, trials: [], passRate: 0 },
    ])
  );

  const runTrial = async (scenario: Scenario, trial: number): Promise<TrialResult> => {
    const usage: UsageRecord[] = [];
    const judgeStart = judgeUsage.length;
    const started = Date.now();

    const attempt = async () => {
      usage.length = 0;
      const registry = harness.anthropicRegistry(model, usage);
      const signal = AbortSignal.timeout(TIMEOUT_MS[scenario.tier]);
      if (scenario.tier === "subagent") {
        return withTimeout(harness.runSubagent(scenario, registry), TIMEOUT_MS.subagent);
      }
      if (scenario.tier === "e2e") return e2e!.runE2E(scenario, registry, signal);
      return harness.runRoutingTurn(scenario, registry, signal);
    };

    let outcome: Outcome | undefined;
    let error: string | undefined;
    for (let i = 0; i < 2 && !outcome; i++) {
      try {
        outcome = await attempt();
        error = undefined;
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
    }

    const checks: CheckResult[] = outcome
      ? scenario.checks.map((c) => {
          const reason = c.run(outcome);
          return { label: c.label, pass: reason === null, reason };
        })
      : [];

    let verdicts: JudgeVerdict[] | undefined;
    if (outcome && scenario.judge && checks.every((c) => c.pass)) {
      try {
        verdicts = await harness.judge(judgeRegistry(), {
          intent: scenario.intent,
          userMessage: userText(scenario),
          calls: outcome.calls,
          reply: outcome.text,
          criteria: scenario.judge,
          evidence: scenario.tier === "e2e" && (outcome.data as unknown[] | undefined)?.length ? outcome.data : undefined,
          finishReason: outcome.finishReason,
        });
      } catch (e) {
        error = `judge failed: ${e instanceof Error ? e.message : String(e)}`;
      }
    }

    const costUsd = harness.costOf(usage);
    const judgeCostUsd = harness.costOf(judgeUsage.slice(judgeStart));
    spent += costUsd + judgeCostUsd;

    return {
      trial,
      passed: !!outcome && !error && checks.every((c) => c.pass) && (verdicts ?? []).every((v) => v.pass),
      checks,
      judge: verdicts,
      outcome,
      error,
      latencyMs: Date.now() - started,
      costUsd,
      judgeCostUsd,
      usage: [...usage],
    };
  };

  const queue = selected.flatMap((s) => Array.from({ length: trials }, (_, t) => ({ s, t: t + 1 })));
  let done = 0;
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      if (spent >= maxUsd) {
        stoppedByBudget = true;
        break;
      }
      const result = await runTrial(job.s, job.t);
      results.get(job.s.id)!.trials.push(result);
      done++;
      const mark = result.passed ? "pass" : "FAIL";
      const why = result.passed
        ? ""
        : ` ${result.error ?? [...result.checks.filter((c) => !c.pass).map((c) => `${c.label}: ${c.reason}`), ...(result.judge ?? []).filter((v) => !v.pass).map((v) => `judge: ${v.criterion} (${v.reason})`)].join(" | ")}`;
      console.log(`[${done}/${selected.length * trials}] ${mark} ${job.s.id} t${job.t} $${spent.toFixed(4)}${why}`);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  if (e2e) await e2e.closeDatabase();

  for (const r of results.values()) {
    r.trials.sort((a, b) => a.trial - b.trial);
    r.passRate = r.trials.length ? r.trials.filter((t) => t.passed).length / r.trials.length : 0;
  }

  const gitSha = Bun.spawnSync(["git", "rev-parse", "--short", "HEAD"]).stdout.toString().trim();
  const report: Report = {
    runId,
    startedAt: startedAt.toISOString(),
    finishedAt: new Date().toISOString(),
    gitSha,
    model,
    judgeModel,
    trials,
    tiers,
    maxUsd,
    costUsd: spent,
    stoppedByBudget,
    blocked,
    judgeSelfCheck,
    scenarios: [...results.values()],
  };

  const previous = args.compare
    ? (JSON.parse(await readFile(path.join(RESULTS_DIR, args.compare, "report.json"), "utf8")) as Report)
    : null;

  const dir = path.join(RESULTS_DIR, runId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "report.json"), JSON.stringify(report, null, 2));
  const summary = renderSummary(report, previous);
  await writeFile(path.join(dir, "summary.md"), summary);
  console.log(`\n${summary}\nReport: ${path.relative(process.cwd(), dir)}`);

  const mustFailed = report.scenarios.some((s) => s.severity === "must" && s.passRate < 1);
  return args.strict && mustFailed ? 1 : 0;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const usd = (n: number) => `$${n.toFixed(4)}`;

/** Readable summary: pass rates per tier and category, must failures, flaky scenarios, cost, deltas. */
function renderSummary(report: Report, previous: Report | null) {
  const ran = report.scenarios.filter((s) => s.trials.length);
  const groups = new Map<string, ScenarioResult[]>();
  for (const s of ran) {
    const key = `${s.tier} / ${s.category}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  const trialsOf = (xs: ScenarioResult[]) => xs.flatMap((s) => s.trials);
  const rate = (xs: ScenarioResult[]) => {
    const t = trialsOf(xs);
    return t.length ? t.filter((x) => x.passed).length / t.length : 0;
  };
  const cost = (xs: ScenarioResult[]) => trialsOf(xs).reduce((sum, t) => sum + t.costUsd + t.judgeCostUsd, 0);

  const lines = [
    `# AI scenario run ${report.runId}`,
    "",
    `Model ${report.model}, judge ${report.judgeModel}, ${report.trials} trial(s), commit ${report.gitSha}. Cost ${usd(report.costUsd)} (cap $${report.maxUsd})${report.stoppedByBudget ? ", stopped by the cost cap" : ""}.`,
    "",
    "| Tier / category | Scenarios | Trials passed | Pass rate | Cost |",
    "| --- | --- | --- | --- | --- |",
    ...[...groups].map(([key, xs]) => {
      const t = trialsOf(xs);
      return `| ${key} | ${xs.length} | ${t.filter((x) => x.passed).length}/${t.length} | ${pct(rate(xs))} | ${usd(cost(xs))} |`;
    }),
    `| All | ${ran.length} | ${trialsOf(ran).filter((x) => x.passed).length}/${trialsOf(ran).length} | ${pct(rate(ran))} | ${usd(cost(ran))} |`,
    "",
  ];

  const failing = ran.filter((s) => s.passRate < 1);
  const mustFailing = failing.filter((s) => s.severity === "must");
  lines.push(`## Must failures (${mustFailing.length})`, "");
  lines.push(...(mustFailing.length ? mustFailing.map((s) => `- ${s.id} (${pct(s.passRate)}): ${s.intent}`) : ["None."]), "");

  const flaky = ran.filter((s) => s.passRate > 0 && s.passRate < 1);
  if (flaky.length) lines.push("## Flaky", "", ...flaky.map((s) => `- ${s.id} (${pct(s.passRate)}): ${s.intent}`), "");

  if (report.blocked?.length) {
    lines.push(`## Blocked (${report.blocked.length})`, "", ...report.blocked.map((b) => `- ${b.id}: ${b.reason}`), "");
  }

  lines.push(`## Failures (${failing.length})`, "");
  for (const s of failing) {
    lines.push(`### ${s.id} ${s.severity} ${pct(s.passRate)}: ${s.intent}`);
    for (const t of s.trials.filter((x) => !x.passed)) {
      const reasons = [
        ...(t.error ? [`error: ${t.error}`] : []),
        ...t.checks.filter((c) => !c.pass).map((c) => `${c.label}: ${c.reason}`),
        ...(t.judge ?? []).filter((v) => !v.pass).map((v) => `judge "${v.criterion}": ${v.reason}`),
      ];
      const call = t.outcome?.calls[0];
      lines.push(
        `- trial ${t.trial}: ${reasons.join("; ")}`,
        `  - tool: ${call ? `${call.name} ${JSON.stringify(call.input).slice(0, 240)}` : "none"}${t.outcome?.finishReason ? `, finish ${t.outcome.finishReason}` : ""}`,
        ...(t.outcome?.text ? [`  - reply: ${t.outcome.text.replace(/\s+/g, " ").slice(0, 400)}`] : [])
      );
    }
    lines.push("");
  }

  if (previous) {
    const before = new Map(previous.scenarios.map((s) => [s.id, s]));
    const changed = ran
      .map((s) => ({ s, prev: before.get(s.id) }))
      .filter(({ s, prev }) => prev && prev.trials.length && prev.passRate !== s.passRate);
    lines.push(`## Compared with ${previous.runId}`, "");
    lines.push(`Overall ${pct(rate(previous.scenarios.filter((s) => s.trials.length)))} -> ${pct(rate(ran))}, cost ${usd(previous.costUsd)} -> ${usd(report.costUsd)}.`, "");
    lines.push(...(changed.length ? changed.map(({ s, prev }) => `- ${s.id}: ${pct(prev!.passRate)} -> ${pct(s.passRate)}`) : ["No scenario changed."]), "");
  }

  return lines.join("\n");
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(2);
  }
);
