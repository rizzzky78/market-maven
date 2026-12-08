import { http, HttpResponse } from "msw";

/**
 * In-memory Upstash Redis REST API covering the commands the app uses
 * (rate limits and caches): GET, SET (EX/PX/NX), DEL, INCR, INCRBY, EXPIRE,
 * TTL, EXISTS and the fixed-window EVAL script of `src/lib/auth/rate-limit.ts`.
 */

type Entry = { value: string; expiresAt: number | null };

const store = new Map<string, Entry>();

/** Clears every key, for test isolation. */
export const resetUpstash = () => store.clear();

const live = (key: string): Entry | undefined => {
  const entry = store.get(key);
  if (entry && entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry;
};

const ttlOf = (key: string) => {
  const entry = live(key);
  if (!entry) return -2;
  if (entry.expiresAt === null) return -1;
  return Math.ceil((entry.expiresAt - Date.now()) / 1000);
};

const incrBy = (key: string, by: number) => {
  const entry = live(key);
  const next = Number(entry?.value ?? 0) + by;
  store.set(key, { value: String(next), expiresAt: entry?.expiresAt ?? null });
  return next;
};

const expire = (key: string, seconds: number) => {
  const entry = live(key);
  if (!entry) return 0;
  entry.expiresAt = Date.now() + seconds * 1000;
  return 1;
};

type Result = string | number | null | Result[];

function run([rawName, ...args]: (string | number)[]): Result {
  const name = String(rawName).toLowerCase();
  const key = String(args[0]);

  switch (name) {
    case "get":
      return live(key)?.value ?? null;
    case "set": {
      const options = args.slice(2).map((a) => String(a).toLowerCase());
      if (options.includes("nx") && live(key)) return null;
      const ex = options.indexOf("ex");
      const px = options.indexOf("px");
      const expiresAt =
        ex >= 0 ? Date.now() + Number(args[ex + 3]) * 1000 : px >= 0 ? Date.now() + Number(args[px + 3]) : null;
      store.set(key, { value: String(args[1]), expiresAt });
      return "OK";
    }
    case "del":
      return args.filter((k) => store.delete(String(k))).length;
    case "exists":
      return args.filter((k) => live(String(k))).length;
    case "incr":
      return incrBy(key, 1);
    case "incrby":
      return incrBy(key, Number(args[1]));
    case "expire":
      return expire(key, Number(args[1]));
    case "ttl":
      return ttlOf(key);
    case "eval": {
      /** Only the fixed-window counter script is supported: INCR + EXPIRE + TTL. */
      const [script, , counterKey, window] = args.map(String);
      if (!script.includes("INCR") || !script.includes("EXPIRE")) {
        throw new Error("ERR script not supported by the Upstash mock");
      }
      const count = incrBy(counterKey, 1);
      if (count === 1 || ttlOf(counterKey) < 0) expire(counterKey, Number(window));
      return [count, ttlOf(counterKey)];
    }
    default:
      throw new Error(`ERR unknown command '${name}' in the Upstash mock`);
  }
}

const encode = (value: Result): Result =>
  typeof value === "string" && value !== "OK"
    ? Buffer.from(value, "utf8").toString("base64")
    : Array.isArray(value)
      ? value.map(encode)
      : value;

const execute = (command: (string | number)[], base64: boolean) => {
  try {
    const result = run(command);
    return { result: base64 ? encode(result) : result };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
};

const BASE = /^https:\/\/upstash\.mock\.test/;

export const upstashHandlers = [
  http.post(new RegExp(`${BASE.source}/(pipeline|multi-exec)$`), async ({ request }) => {
    const base64 = request.headers.get("upstash-encoding") === "base64";
    const commands = (await request.json()) as (string | number)[][];
    return HttpResponse.json(commands.map((c) => execute(c, base64)));
  }),
  http.post(new RegExp(`${BASE.source}/?$`), async ({ request }) => {
    const base64 = request.headers.get("upstash-encoding") === "base64";
    const outcome = execute((await request.json()) as (string | number)[], base64);
    return HttpResponse.json(outcome, { status: "error" in outcome ? 400 : 200 });
  }),
];
